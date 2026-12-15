import app from './app.js';

const PORT = Number(process.env.PORT || 4001);

app.listen(PORT, () => {
  console.log(`HARVI VMS API server running on http://localhost:${PORT}`);
});
