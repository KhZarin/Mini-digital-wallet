// POST /api/send   body: { to_email, amount, pin, note? }
// req.currentUser is set by the stub login middleware.
const express = require('express');
const { createSendMoney, SendError } = require('../services/sendMoney');

module.exports = function sendRouter({ verifyPin, auth }) {
  const router = express.Router();
  const sendMoney = createSendMoney({ verifyPin });

  router.post('/send', auth, async (req, res) => {
    try {
      const result = await sendMoney(req.currentUser, req.body || {});
      res.status(201).json({ message: 'Money sent', ...result });
    } catch (e) {
      if (e instanceof SendError) return res.status(e.status).json({ error: e.message, code: e.code });
      console.error(e);
      res.status(500).json({ error: 'Transfer failed' });
    }
  });

  return router;
};
