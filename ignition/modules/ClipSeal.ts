import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

export default buildModule('ClipSealModule', (m) => {
  const sealedRate = m.contract('ClipSeal');
  return { sealedRate };
});
