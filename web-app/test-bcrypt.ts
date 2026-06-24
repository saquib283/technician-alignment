import { compare } from 'bcryptjs';

async function test() {
  const isMatch = await compare('SHERlocked99!', '$2b$12$cMh2nJNLuE4/wFY8R/Iv.O7QSL/vkkA5rIOsg0k5YoIbZxGAwTyXm');
  console.log('Match:', isMatch);
}

test();
