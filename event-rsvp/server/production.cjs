const path = require('path');
const express = require('express');
const cors = require('cors');
const { api } = require('./api.cjs');

const app = express();
app.use(cors());
app.use('/api', api);

// Serve the built React app for everything else
const distDir = path.join(__dirname, '..', 'dist');
app.use(express.static(distDir));
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
