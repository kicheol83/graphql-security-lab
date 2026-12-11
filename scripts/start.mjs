const mode = process.argv[2];
if (!['baseline', 'secure'].includes(mode)) throw new Error('Invalid mode');
process.env.LAB_MODE = mode;
await import('../dist/main.js');
