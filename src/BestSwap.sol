// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "openzeppelin-contracts/contracts/token/ERC20/IERC20.sol";
import "openzeppelin-contracts/contracts/token/ERC20/utils/SafeERC20.sol";
import "openzeppelin-contracts/contracts/access/Ownable.sol";
import "./interfaces/IV2Router.sol";

/// @title BestSwap — Uniswap V2 swap wrapper with protocol fee and BPS slippage protection
contract BestSwap is Ownable {
    using SafeERC20 for IERC20;

    address public immutable router;
    address public feeCollector;
    uint256 public feeBps;

    uint256 public constant BPS_BASE = 10_000;
    uint256 public constant MAX_FEE_BPS = 500; // 5% hard cap

    event Swapped(
        address indexed user,
        address indexed tokenIn,
        address indexed tokenOut,
        uint256 amountIn,
        uint256 amountOut,
        uint256 fee
    );
    event FeeUpdated(uint256 newFeeBps);
    event FeeCollectorUpdated(address newCollector);

    error ZeroAddress();
    error ZeroAmount();
    error FeeTooHigh();
    error InvalidPath();
    error DeadlineExpired();

    constructor(address _router, address _feeCollector, uint256 _feeBps, address _owner)
        Ownable(_owner)
    {
        if (_router == address(0) || _feeCollector == address(0)) revert ZeroAddress();
        if (_feeBps > MAX_FEE_BPS) revert FeeTooHigh();
        router = _router;
        feeCollector = _feeCollector;
        feeBps = _feeBps;
    }

    /// @notice Swap tokens via Uniswap V2. Fee deducted from amountIn before swap.
    /// @param amountIn      Amount of tokenIn to spend (including fee)
    /// @param maxSlippageBps Max acceptable slippage from current price (e.g. 50 = 0.5%)
    /// @param path          Token swap path [tokenIn, ..., tokenOut]
    /// @param deadline      Unix timestamp after which the tx reverts
    function swap(uint256 amountIn, uint256 maxSlippageBps, address[] calldata path, uint256 deadline)
        external
        returns (uint256 amountOut)
    {
        if (amountIn == 0) revert ZeroAmount();
        if (path.length < 2) revert InvalidPath();
        if (block.timestamp > deadline) revert DeadlineExpired();

        // 1. Pull tokens from user
        IERC20(path[0]).safeTransferFrom(msg.sender, address(this), amountIn);

        // 2. Deduct protocol fee
        uint256 fee = (amountIn * feeBps) / BPS_BASE;
        uint256 amountAfterFee = amountIn - fee;
        if (fee > 0) IERC20(path[0]).safeTransfer(feeCollector, fee);

        // 3. Compute minAmountOut using current price + slippage BPS
        uint256[] memory expected = IV2Router(router).getAmountsOut(amountAfterFee, path);
        uint256 expectedOut = expected[expected.length - 1];
        uint256 minOut = expectedOut - (expectedOut * maxSlippageBps / BPS_BASE);

        // 4. Approve router and execute swap
        IERC20(path[0]).approve(router, amountAfterFee);
        uint256[] memory amounts = IV2Router(router).swapExactTokensForTokens(
            amountAfterFee, minOut, path, msg.sender, deadline
        );
        amountOut = amounts[amounts.length - 1];

        emit Swapped(msg.sender, path[0], path[path.length - 1], amountIn, amountOut, fee);
    }

    /// @notice Preview swap: returns expected output and fee without executing.
    function previewSwap(uint256 amountIn, address[] calldata path)
        external
        view
        returns (uint256 expectedOut, uint256 fee)
    {
        fee = (amountIn * feeBps) / BPS_BASE;
        uint256 amountAfterFee = amountIn - fee;
        uint256[] memory amounts = IV2Router(router).getAmountsOut(amountAfterFee, path);
        expectedOut = amounts[amounts.length - 1];
    }

    // ─── Owner ────────────────────────────────────────────────────────────────

    function setFeeBps(uint256 newFeeBps) external onlyOwner {
        if (newFeeBps > MAX_FEE_BPS) revert FeeTooHigh();
        feeBps = newFeeBps;
        emit FeeUpdated(newFeeBps);
    }

    function setFeeCollector(address newCollector) external onlyOwner {
        if (newCollector == address(0)) revert ZeroAddress();
        feeCollector = newCollector;
        emit FeeCollectorUpdated(newCollector);
    }
}
