const express = require('express');


/**
 * CORS
 */
const cors = require('cors');

const whitelist = ['http://localhost:3001', 'http://example2.com']

const corsOptions = {
    origin: function (origin, callback) {
        if (whitelist.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    }
};


module.exports = function (app) {

    /**
     * ROUTES
     */

    const masterCodersFact = require('./Routes/masterCodersFact');
    const masterCodersFactApi = require('./Routes/masterCodersFactApi');

    app.use(cors());
    app.use(express.json());
    app.use(express.urlencoded({ extended: false }));   // Used with FORMS. The name of the input will be found as req.body.email


    /**
     * ROUTES
     */
    app.use('/back/api_fact', masterCodersFact);
    app.use('/api_fact', masterCodersFactApi);

};