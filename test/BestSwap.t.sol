// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/BestSwap.sol";
import "openzeppelin-contracts/contracts/token/ERC20/ERC20.sol";

/// @dev Mock ERC20 with open mint
contract MockToken is ERC20 {
    constructor(string memory name, string memory symbol) ERC20(name, symbol) {}
    function mint(address to, uint256 amount) external { _mint(to, amount); }
}

/// @dev Mock Uniswap V2 Router — 1:2 fixed rate (1 tokenIn → 2 tokenOut)
contract MockRouter {
    uint256 public constant RATE = 2;

    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256, /* amountOutMin */
        address[] calldata path,
        address to,
        uint256 /* deadline */
    ) external returns (uint256[] memory amounts) {
        uint256 out = amountIn * RATE;
        MockToken(path[path.length - 1]).mint(to, out);

        amounts = new uint256[](path.length);
        amounts[0] = amountIn;
        amounts[amounts.length - 1] = out;
    }

    function getAmountsOut(uint256 amountIn, address[] calldata path)
        external
        pure
        returns (uint256[] memory amounts)
    {
        amounts = new uint256[](path.length);
        amounts[0] = amountIn;
        amounts[amounts.length - 1] = amountIn * RATE;
    }
}

contract BestSwapTest is Test {
    BestSwap public bestSwap;
    MockRouter public mockRouter;
    MockToken public tokenIn;
    MockToken public tokenOut;

    address owner = address(0x1);
    address feeCollector = address(0x2);
    address user = address(0x3);
    address stranger = address(0x99);

    uint256 constant FEE_BPS = 30; // 0.3%
    uint256 constant AMOUNT_IN = 1000 ether;
    uint256 constant DEADLINE = type(uint256).max;

    address[] path;

    function setUp() public {
        mockRouter = new MockRouter();
        tokenIn = new MockToken("TokenIn", "TIN");
        tokenOut = new MockToken("TokenOut", "TOUT");

        vm.prank(owner);
        bestSwap = new BestSwap(address(mockRouter), feeCollector, FEE_BPS, owner);

        tokenIn.mint(user, AMOUNT_IN * 10);
        vm.prank(user);
        tokenIn.approve(address(bestSwap), type(uint256).max);

        path = new address[](2);
        path[0] = address(tokenIn);
        path[1] = address(tokenOut);
    }

    // ─── constructor ──────────────────────────────────────────────────────────

    function test_constructor_setsValues() public view {
        assertEq(bestSwap.router(), address(mockRouter));
        assertEq(bestSwap.feeCollector(), feeCollector);
        assertEq(bestSwap.feeBps(), FEE_BPS);
    }

    function test_constructor_revertsZeroRouter() public {
        vm.prank(owner);
        vm.expectRevert(BestSwap.ZeroAddress.selector);
        new BestSwap(address(0), feeCollector, FEE_BPS, owner);
    }

    function test_constructor_revertsZeroFeeCollector() public {
        vm.prank(owner);
        vm.expectRevert(BestSwap.ZeroAddress.selector);
        new BestSwap(address(mockRouter), address(0), FEE_BPS, owner);
    }

    function test_constructor_revertsIfFeeTooHigh() public {
        vm.prank(owner);
        vm.expectRevert(BestSwap.FeeTooHigh.selector);
        new BestSwap(address(mockRouter), feeCollector, 501, owner);
    }

    // ─── swap ─────────────────────────────────────────────────────────────────

    function test_swap_deductsFeeToCollector() public {
        vm.prank(user);
        bestSwap.swap(AMOUNT_IN, 50, path, DEADLINE);

        uint256 expectedFee = (AMOUNT_IN * FEE_BPS) / 10_000;
        assertEq(tokenIn.balanceOf(feeCollector), expectedFee);
    }

    function test_swap_sendsOutputToUser() public {
        uint256 expectedFee = (AMOUNT_IN * FEE_BPS) / 10_000;
        uint256 amountAfterFee = AMOUNT_IN - expectedFee;
        uint256 expectedOut = amountAfterFee * 2; // MockRouter 1:2 rate

        vm.prank(user);
        bestSwap.swap(AMOUNT_IN, 50, path, DEADLINE);

        assertEq(tokenOut.balanceOf(user), expectedOut);
    }

    function test_swap_emitsEvent() public {
        uint256 fee = (AMOUNT_IN * FEE_BPS) / 10_000;
        uint256 amountAfterFee = AMOUNT_IN - fee;
        uint256 expectedOut = amountAfterFee * 2;

        vm.expectEmit(true, true, true, true);
        emit BestSwap.Swapped(user, address(tokenIn), address(tokenOut), AMOUNT_IN, expectedOut, fee);

        vm.prank(user);
        bestSwap.swap(AMOUNT_IN, 50, path, DEADLINE);
    }

    function test_swap_revertsIfZeroAmount() public {
        vm.prank(user);
        vm.expectRevert(BestSwap.ZeroAmount.selector);
        bestSwap.swap(0, 50, path, DEADLINE);
    }

    function test_swap_revertsIfInvalidPath() public {
        address[] memory shortPath = new address[](1);
        shortPath[0] = address(tokenIn);

        vm.prank(user);
        vm.expectRevert(BestSwap.InvalidPath.selector);
        bestSwap.swap(AMOUNT_IN, 50, shortPath, DEADLINE);
    }

    function test_swap_revertsIfDeadlineExpired() public {
        vm.warp(1000);

        vm.prank(user);
        vm.expectRevert(BestSwap.DeadlineExpired.selector);
        bestSwap.swap(AMOUNT_IN, 50, path, 999);
    }

    // ─── previewSwap ──────────────────────────────────────────────────────────

    function test_previewSwap_returnsExpectedOutAndFee() public view {
        uint256 expectedFee = (AMOUNT_IN * FEE_BPS) / 10_000;
        uint256 amountAfterFee = AMOUNT_IN - expectedFee;
        uint256 expectedOut = amountAfterFee * 2;

        (uint256 out, uint256 fee) = bestSwap.previewSwap(AMOUNT_IN, path);

        assertEq(fee, expectedFee);
        assertEq(out, expectedOut);
    }

    function test_previewSwap_doesNotChangeState() public {
        bestSwap.previewSwap(AMOUNT_IN, path);
        assertEq(tokenIn.balanceOf(feeCollector), 0);
    }

    // ─── setFeeBps ────────────────────────────────────────────────────────────

    function test_setFeeBps_updatesValue() public {
        vm.prank(owner);
        bestSwap.setFeeBps(100);
        assertEq(bestSwap.feeBps(), 100);
    }

    function test_setFeeBps_emitsEvent() public {
        vm.expectEmit(false, false, false, true);
        emit BestSwap.FeeUpdated(100);

        vm.prank(owner);
        bestSwap.setFeeBps(100);
    }

    function test_setFeeBps_revertsIfNotOwner() public {
        vm.prank(stranger);
        vm.expectRevert();
        bestSwap.setFeeBps(100);
    }

    function test_setFeeBps_revertsIfTooHigh() public {
        vm.prank(owner);
        vm.expectRevert(BestSwap.FeeTooHigh.selector);
        bestSwap.setFeeBps(501);
    }

    // ─── setFeeCollector ──────────────────────────────────────────────────────

    function test_setFeeCollector_updatesAddress() public {
        vm.prank(owner);
        bestSwap.setFeeCollector(address(0xABC));
        assertEq(bestSwap.feeCollector(), address(0xABC));
    }

    function test_setFeeCollector_revertsIfNotOwner() public {
        vm.prank(stranger);
        vm.expectRevert();
        bestSwap.setFeeCollector(address(0xABC));
    }

    function test_setFeeCollector_revertsIfZeroAddress() public {
        vm.prank(owner);
        vm.expectRevert(BestSwap.ZeroAddress.selector);
        bestSwap.setFeeCollector(address(0));
    }

    // ─── fuzz ─────────────────────────────────────────────────────────────────

    function testFuzz_swap_feeAlwaysCorrect(uint256 amountIn) public {
        amountIn = bound(amountIn, 1 ether, 1_000 ether);

        tokenIn.mint(user, amountIn);

        vm.prank(user);
        bestSwap.swap(amountIn, 100, path, DEADLINE);

        uint256 expectedFee = (amountIn * FEE_BPS) / 10_000;
        assertEq(tokenIn.balanceOf(feeCollector), expectedFee);
    }
}
