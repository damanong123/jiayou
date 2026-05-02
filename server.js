const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const merchantRoutes = require('./routes/merchants');
const customerRoutes = require('./routes/customers');
const pointsRoutes = require('./routes/points');
const reservationRoutes = require('./routes/reservations');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/merchants', merchantRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/points', pointsRoutes);
app.use('/api/reservations', reservationRoutes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`加油预约应用已启动，访问 http://localhost:${PORT}`);
});
