// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Script.sol";
import "../src/TestTokens.sol";

interface IRouter {
    function addLiquidity(
        address tokenA, address tokenB,
        uint256 amountADesired, uint256 amountBDesired,
        uint256 amountAMin, uint256 amountBMin,
        address to, uint256 deadline
    ) external returns (uint256, uint256, uint256);
}

contract SetupPair is Script {
    address constant ROUTER = 0xC532a74256D3Db42D0Bf7a0400fEFDbad7694008;

    function run() external {
        vm.startBroadcast();

        // Deploy two test tokens (18 decimals)
        TestToken alpha = new TestToken("Alpha Token", "ALPHA", 18);
        console.log("ALPHA deployed at:", address(alpha));

        TestToken beta = new TestToken("Beta Token", "BETA", 18);
        console.log("BETA deployed at:", address(beta));

        // Mint liquidity amounts to deployer
        uint256 liqAmount = 1_000 ether; // 1,000 tokens each
        alpha.mint(msg.sender, liqAmount * 2); // extra for swapping
        beta.mint(msg.sender, liqAmount * 2);

        // Approve router
        alpha.approve(ROUTER, liqAmount);
        beta.approve(ROUTER, liqAmount);

        // Add liquidity: 1,000 ALPHA / 1,000 BETA (1:1 rate)
        IRouter(ROUTER).addLiquidity(
            address(alpha), address(beta),
            liqAmount, liqAmount,
            0, 0,
            msg.sender,
            block.timestamp + 300
        );

        console.log("Liquidity pair created: ALPHA / BETA (1:1)");

        vm.stopBroadcast();
    }
}
