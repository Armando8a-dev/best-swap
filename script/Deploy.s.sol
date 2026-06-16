// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Script.sol";
import "../src/BestSwap.sol";

contract Deploy is Script {
    // Uniswap V2 Router on Sepolia
    address constant UNISWAP_V2_ROUTER = 0xC532a74256D3Db42D0Bf7a0400fEFDbad7694008;

    function run() external {
        address deployer = vm.envAddress("DEPLOYER_ADDRESS");

        vm.startBroadcast();
        BestSwap swap = new BestSwap(
            UNISWAP_V2_ROUTER,
            deployer, // fee collector = deployer for demo
            30,       // 0.3% fee
            deployer
        );
        console.log("BestSwap deployed at:", address(swap));
        vm.stopBroadcast();
    }
}
