// Prints dev anon + service_role keys signed with the local JWT secret.
import jwt from 'jsonwebtoken';
const s = process.env.LS_JWT_SECRET || 'super-secret-jwt-token-with-at-least-32-characters-long';
const exp = Math.floor(Date.now()/1000) + 10*365*24*3600;
console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY=' + jwt.sign({ role: 'anon', iss: 'supabase-local', exp }, s));
console.log('SUPABASE_SERVICE_ROLE_KEY=' + jwt.sign({ role: 'service_role', iss: 'supabase-local', exp }, s));
