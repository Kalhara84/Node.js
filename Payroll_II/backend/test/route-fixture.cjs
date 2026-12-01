const { Router } = require('express');
const routes = require('../dist/routes').default;

// Fixtures provide their own identity and access rights; keep real endpoint and error layers.
module.exports = () => {
    const router = Router();
    router.stack = routes.stack.filter(layer => layer.route || layer.handle.length === 4 || layer.name === 'jsonParser');
    return router;
};
