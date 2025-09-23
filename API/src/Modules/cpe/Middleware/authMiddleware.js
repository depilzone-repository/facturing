const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
    const token = req.headers['x-auth-token'];

    if (!token) return res.status(401).send({'msg': 'Acceso denegado. No token provided.'});

    try {
        // 1. valida la estructura del token
        const decoded = jwt.verify(token, process.env.jwtPrivateKey);
        req.certificate_filename = decoded.certificate_filename;
        req.certificate_password = decoded.certificate_password;
        req.secondary_user_name = decoded.secondary_user_name;
        req.secondary_user_password = decoded.secondary_user_password;

        req.ruc = decoded.ruc;
        req.nombre_comercial = decoded.nombre_comercial;
        req.razon_social = decoded.razon_social;
        req.direccion = decoded.direccion;
        req.pais = decoded.pais;
        req.departamento = decoded.departamento;
        req.provincia = decoded.provincia;
        req.distrito = decoded.distrito;
        req.ubigeo = decoded.ubigeo;
        req.celular = decoded.celular;
        req.mensaje = decoded.mensaje;
        req.serie_facturas = decoded.serie_facturas;
        req.serie_boletas = decoded.serie_boletas;
        req.declaracion_automatica = decoded.declaracion_automatica;

        next();

	}
	catch (ex) {
		res.status(400).send({'msg': 'Invalid Auth token.'});
	}

};