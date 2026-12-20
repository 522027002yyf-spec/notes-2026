'use strict';

// v1: TNGT + version byte | 16-byte salt | 12-byte IV | ciphertext + 16-byte tag.
// The entire 33-byte header is authenticated. All sizes and KDF settings are fixed.
const backupV1 = {
  magic: new Uint8Array([0x54, 0x4e, 0x47, 0x54, 1]),
  headerSize: 33,
  tagSize: 16,
  maxSize: 20 * 1024 * 1024,
  async key(password, header, use) {
    if (!globalThis.crypto?.subtle) throw new Error('请在支持 Web Crypto 的安全页面中使用备份。');
    if (typeof password !== 'string' || !password.length) throw new Error('请输入备份密码。');
    const material = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: header.subarray(5, 21), iterations: 600000 },
      material, { name: 'AES-GCM', length: 256 }, false, [use]
    );
  },
  params(header) {
    return { name: 'AES-GCM', iv: header.subarray(21), additionalData: header, tagLength: 128 };
  }
};

async function encryptBackup(data, password) {
  const v = backupV1;
  const json = JSON.stringify(data);
  if (json === undefined) throw new Error('没有可备份的数据。');
  const bytes = new TextEncoder().encode(json);
  if (bytes.length + v.headerSize + v.tagSize > v.maxSize) throw new Error('备份超过 20 MiB。');
  const header = new Uint8Array(v.headerSize);
  header.set(v.magic);
  crypto.getRandomValues(header.subarray(v.magic.length));
  const key = await v.key(password, header, 'encrypt');
  const encrypted = await crypto.subtle.encrypt(v.params(header), key, bytes);
  return new Blob([header, encrypted], { type: 'application/octet-stream' });
}

async function decryptBackup(file, password) {
  const v = backupV1;
  if (!(file instanceof Blob) || file.size <= v.headerSize + v.tagSize || file.size > v.maxSize) {
    throw new Error('请选择有效的备份文件，最大 20 MiB。');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!v.magic.every((n, i) => bytes[i] === n)) throw new Error('备份格式或版本不支持。');
  const header = bytes.subarray(0, v.headerSize);
  const key = await v.key(password, header, 'decrypt');
  try {
    const clear = await crypto.subtle.decrypt(v.params(header), key, bytes.subarray(v.headerSize));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(clear));
  } catch {
    throw new Error('密码不正确或备份文件已损坏。');
  }
}
