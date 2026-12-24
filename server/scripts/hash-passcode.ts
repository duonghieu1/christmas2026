import { hashPasscode } from '../src/auth/passcode';

const input = process.argv.slice(2).join(' ').trim();
if (!input) {
  console.error('Cách dùng: npm run hash-passcode "<mat-ma>"');
  process.exit(1);
}

console.log(hashPasscode(input));
