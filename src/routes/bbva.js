import express from 'express';

export function createBbvaRouter(bot) {
  const router = express.Router();

  router.post('/transactions', async (req, res) => {
    if (!req.body.username || !req.body.password) {
      res.status(400).json({ errors: [{ code: 'missing_credentials' }] });
      return;
    }

    try {
      const { error, data } = await bot.fetch({
        username: req.body.username,
        password: req.body.password
      });

      if (error) {
        res.status(500).json({ errors: [error] });
      } else {
        res.status(200).json(data);
      }
    } catch (err) {
      res.status(500).json({
        errors: [{ code: 'run_error', meta: { data: err.toString() } }]
      });
    }
  });

  return router;
}
