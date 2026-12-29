import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

export default buildModule('SealedRateModule', (m) => {
  const sealedRate = m.contract('SealedRate');
  return { sealedRate };
});
