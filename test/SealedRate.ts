import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';

void describe('SealedRate', async function () {
  const connection = await network.create();
  const { fhevm, viem } = connection;
  const [brand, creator, creator2, creator3] = await viem.getWalletClients();

  async function enc(value: number, contract: `0x${string}`, user: `0x${string}`) {
    return fhevm.helpers.encryptUint64({ value, contractAddress: contract, userAddress: user });
  }

  async function setup() {
    const sr = await viem.deployContract('SealedRate');
    // rate $5/1k views = 5000 milli, cap $750, min 1000 views, min 40% US
    const rate = await enc(5000, sr.address, brand.account.address);
    const cap = await enc(750_000, sr.address, brand.account.address);
    const minViews = await enc(1000, sr.address, brand.account.address);
    const minUs = await enc(4000, sr.address, brand.account.address);
    await sr.write.createCampaign([
      rate.externalEuint64, rate.inputProof,
      cap.externalEuint64, cap.inputProof,
      minViews.externalEuint64, minViews.inputProof,
      minUs.externalEuint64, minUs.inputProof,
    ]);
    return sr;
  }

  async function claim(sr: Awaited<ReturnType<typeof setup>>, who: typeof creator, views: number, usBps: number) {
    const v = await enc(views, sr.address, who.account.address);
    const u = await enc(usBps, sr.address, who.account.address);
    const asCreator = await viem.getContractAt('SealedRate', sr.address, { client: { wallet: who } });
    await asCreator.write.submitClaim([0n, v.externalEuint64, v.inputProof, u.externalEuint64, u.inputProof]);
    return fhevm.helpers.decryptUint64({
      euint64: await sr.read.getPayout([0n, who.account.address]),
      contractAddress: sr.address,
      userAddress: who.account.address,
    });
  }

  void it('valid claim: 1691 views @ $5/1k = $8.455', async function () {
    const sr = await setup();
    assert.equal(await claim(sr, creator, 1691, 5500), 8455n);
  });

  void it('below min views pays 0', async function () {
    const sr = await setup();
    assert.equal(await claim(sr, creator, 500, 9000), 0n);
  });

  void it('US share too low pays 0', async function () {
    const sr = await setup();
    assert.equal(await claim(sr, creator, 5000, 450), 0n);
  });

  void it('cap applies: 1M views capped at $750', async function () {
    const sr = await setup();
    assert.equal(await claim(sr, creator, 1_000_000, 8000), 750_000n);
  });

  void it('brand decrypts total spent, sums claims', async function () {
    const sr = await setup();
    await claim(sr, creator, 1691, 5500); // 8455
    await claim(sr, creator2, 2000, 6000); // 10000
    await claim(sr, creator3, 500, 9000); // 0
    const spent = await fhevm.helpers.decryptUint64({
      euint64: await sr.read.getTotalSpent([0n]),
      contractAddress: sr.address,
      userAddress: brand.account.address,
    });
    assert.equal(spent, 18455n);
  });

  void it('double claim reverts', async function () {
    const sr = await setup();
    await claim(sr, creator, 1691, 5500);
    await assert.rejects(claim(sr, creator, 1691, 5500));
  });
});
