const express = require('express');
const router = express.Router();

let { xmlDoc, xmlEnvelope, xmlDoc_envio_resumen, xmlEnvelopeTickets, xmlDoc_envio_resumen_anulaciones, xmlEnvelopeResumenes, xmlDoc_nota_credito, xmlDoc_nota_debito } = require('../Library/xml');
const { xmlSign } = require('../Library/sign');
const { Buffer } = require('buffer');

const fs = require('fs');
var axios = require('axios');
const AdmZip = require('adm-zip');
const path = require('path');
const authMiddleware = require('../Middleware/authMiddleware');
var DOMParser = new (require('xmldom')).DOMParser;
let XMLSerializer = new(require('xmldom').XMLSerializer);

const jwt = require('jsonwebtoken');
const { wsdl } = require('../Library/sunat/general');
const { DateTime } = require('luxon');

/**
 * Login
 */
router.post('/auth', async (req, res) => {

    try {
        const username = req.body.username;
        const password = req.body.password;

        
        let variables = fs.readFileSync(__dirname + '/../../../db_credentials.txt');
        let data = JSON.parse(variables);
        
        if(username == "" || password == ""){
            return res.json({
                status: 'danger', 
                msg: "Usuario y/o contraseña vacios"
            });
        }
    
        if(username !== data.USERNAME){
            return res.json({
                status: 'danger', 
                msg: "Usuario incorrecto"
            });
        } 
        
        if(password !== data.PASSWORD) {
            return res.json({
                status: 'danger', 
                msg: "Contraseña incorrecta"
            });
        }

        const payload = {
            username: data.USERNAME,
            certificate_filename: data.CERTIFICATE_FILENAME,
            certificate_password: data.CERTIFICATE_PASSWORD,
            secondary_user_name: data.SECONDARY_USER_NAME,
            secondary_user_password: data.SECONDARY_USER_PASSWORD,

            ruc: data.ruc,
            nombre_comercial: data.nombre_comercial,
            razon_social: data.razon_social,
            direccion: data.direccion,
            pais: data.pais,
            departamento: data.departamento,
            provincia: data.provincia,
            distrito: data.distrito,
            ubigeo: data.ubigeo,
            celular: data.celular,
            mensaje: data.mensaje,
            serie_facturas: data.serie_facturas,
            serie_boletas: data.serie_boletas,
            declaracion_automatica: data.declaracion_automatica,
            environment: data.environment
        };

        const token = jwt.sign(payload, process.env.jwtPrivateKey, { expiresIn: '24h' });

        return res.json({
            status: "success",
            msg: "Usuario logeado satisfactoriamente",
            token: token,
        })

    } catch (error) {
        console.log('-----ERROR:---------------------------------------------------------');
        console.log(error);
        // validar que exista error.response ******

        res.send({
            'status': 'danger',
            'message': error,
        });
    }

});

/**
 * * Emite Facturas, Boletas, Notas de Credito y Notas de Debito
 */

// sin firmar
router.post('/sin_firma', authMiddleware, async (req, res) => {

    try {
        const emisor = req.body.emisor;
        const cliente = req.body.cliente;
        const comprobante = req.body.comprobante;

        if (!emisor || (emisor && Object.keys(emisor).length == 0) ||
            !cliente || (cliente && Object.keys(cliente).length == 0) ||
            !comprobante || (comprobante && Object.keys(comprobante).length == 0)) {

            response_message = {
                "flash": "danger",
                "msg": 'req.body incompleto'
            }
            console.log(response_message)
            return res.send(response_message);
        }

        if(comprobante.total_a_pagar >= 700 && cliente.codigo_tipo_documento_identidad == "0"){
            response_message = {
                "flash": "danger",
                "msg": 'Para una venta por un monto mayor o igual a 700, el cliente no puede ser Público en General'
            }
            console.log(response_message)
            return res.send(response_message);
        }


        /**
         * * Al tratarse de un SEE (Envio desde el "sistema del contribuyente"). Se requiere de firma digital.
         * * En este caso "signature (=firmante)" = "emisor".
         */
        const signature = emisor;


        /**
         * Crear XML
         */
        console.log(emisor.numero_documento + '-' + comprobante.codigo_tipo_documento + '-' + comprobante.serie + '-' + comprobante.correlativo)
        let nombreXML = emisor.numero_documento + '-' + comprobante.codigo_tipo_documento + '-' + comprobante.serie + '-' + comprobante.correlativo;


        let documentoXML;

        switch (comprobante.codigo_tipo_documento) {
            // ANEXO V > Catálogo No. 01: Código de Tipo de documento

            case '01': // Factura
                documentoXML = await xmlDoc(emisor, signature, cliente, comprobante);
                console.log('Tipo de Documento = Factura');
                break;

            case '03': // Boleta
                documentoXML = await xmlDoc(emisor, signature, cliente, comprobante);
                console.log('Tipo de Documento = Boleta');
                break;

            case '07': // Nota de Credito
                documentoXML = await xmlDoc_nota_credito(emisor, signature, cliente, comprobante);
                console.log('Tipo de Documento = Nota de Credito');
                break;

            case '08': // Nota de Debito
                documentoXML = await xmlDoc_nota_debito(emisor, signature, cliente, comprobante);
                console.log('Tipo de Documento = Nota de Debito');
                break;

            default:
                response_message = {
                    "flash": "danger",
                    "msg": 'Codigo de Tipo de Documento No Valido'
                }
                console.log(response_message)
                return res.send(response_message);
                // throw new Error('Codigo de Tipo de Documento No Valido'); // ! esto debe ser un retorno limpio
                // break;
        }

        fs.writeFileSync(path.join(__dirname, '..', 'data', 'a_xml_sin_firma', nombreXML + '.xml'), documentoXML);

        console.log(`Archivo ${nombreXML} guardado (sin firma)`);

        res.send({
            'timestamp': Date.now(),
            'xml': documentoXML,
            'nombre_xml': nombreXML,
            'status': 'success'
        });

    } catch (error) {
        console.log('-----ERROR:---------------------------------------------------------');
        console.log(error);
        // validar que exista error.response ******

        res.send({
            'status': 'danger',
            'message': error,
        });
    }

});

// firmado
router.post('/con_firma', authMiddleware, async (req, res) => {

    try {

        let nombreXML = req.body.xml;
        let certificado = req.certificate_filename;
        let certificado_password = req.certificate_password;
        let comprobante = req.body.comprobante;

        let firmadoXML = await xmlSign(nombreXML, certificado, certificado_password, comprobante.serie, comprobante.correlativo);

        fs.writeFileSync(path.join(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.xml'), firmadoXML);
        console.log(`Archivo ${nombreXML} guardado (firmado)`);

        
        let buffFirmado = Buffer(firmadoXML);
        let xmlFirmadoB64 = buffFirmado.toString('base64');
        /**
         * Comprimir XML
         */
        const zipFile = new AdmZip();
        zipFile.addLocalFile(path.resolve(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.xml'));


        fs.writeFileSync(path.resolve(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.zip'), zipFile.toBuffer());
        console.log(`Archivo ${nombreXML} guardado (comprimido)`);

        res.send({
            'timestamp': Date.now(),
            'xml': firmadoXML,
            'status': 'success'
        });

    } catch (error) {
        console.log('-----ERROR:---------------------------------------------------------');
        console.log(error);
        // validar que exista error.response ******

        res.send({
            'status': 'danger',
            'message': error,
        });
    }

});

// envelope
router.post('/envelope', authMiddleware, async (req, res) => {

    try {
        
        let nombreXML = req.body.xml;
        let emisor = {
            numero_documento: req.body.ruc,
            usuario_sol: req.secondary_user_name,
            clave_sol: req.secondary_user_password,
        };        

        let xmlFileString = fs.readFileSync(path.join(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.zip'), 'base64');
        
        
        /**
         * Empaquetar: "Aplicar envelope"
         */
        let envelope = await xmlEnvelope(nombreXML, xmlFileString, emisor);
        let buffEnvelope = Buffer(envelope);

        console.log(`Archivo ${nombreXML} empaquetado (No guardado)`);

        fs.writeFileSync(path.resolve(__dirname, '..', 'data', 'c_xml_envelopes', nombreXML + '.xml'), buffEnvelope);

        res.send({
            'timestamp': Date.now(),
            'status': "success",
            'envelope': envelope,
        });

    } catch (error) {
        console.log('-----ERROR RUTA: envelope:--------------------------------------------------');
        console.log(error);

        response_message = {
            "flash": "danger",
            "msg": "Hubo un error al generar el Envelope, intente de nuevo mas tarde."
        }
        res.send(response_message);
    }

});

// cdr
router.post('/cdr', authMiddleware, async (req, res) => {
    try {
        let message = '';

        const nombreXML = req.body.xml;
        const envelope1 = fs.readFileSync(path.join(__dirname, '..', 'data', 'c_xml_envelopes', nombreXML + '.xml'), {encoding: 'utf8'});
        let buffEnvelope = Buffer(envelope1);
        let buffB64 = buffEnvelope.toString('base64');

        let test = Buffer.from(buffB64, 'base64');
        let envelope = test.toString('utf8');
        
        /**
         * Enviar
        */
        let config = {
           method: 'post',
           url: req.environment === "produccion" ? wsdl.produccion.url_1 : wsdl.beta.url_1,
           headers: {
               'Content-Type': 'application/xml'
            },
            data: envelope
        };
        console.log('Envio no realizado');

        let response = await axios(config);

        console.log('Envio realizado');

        let code = '';
        let description = '';
        let obs = '';

        let buffCDR = '';
        let buffCDRB64 = '';
        let cdr = "";
        let result = "";

        if (response.status == 200) {
            console.log(`Comunicacion satisfactoria. Response Status= ${response.status}`)
            cdr = response.data;

            let envelope_recibido = DOMParser.parseFromString(response.data, 'text/xml');
            let applicationResponse = envelope_recibido.getElementsByTagName('applicationResponse');
            result = XMLSerializer.serializeToString(envelope_recibido);

            if (applicationResponse.length == 0) {
                // * EXCEPCION (0100-1999)
                /* separa los tipos de error Client o Server */

                code = envelope_recibido.getElementsByTagName('faultcode').item(0).firstChild.nodeValue;
                description = envelope_recibido.getElementsByTagName('faultstring').item(0).firstChild.nodeValue;

                
                message = `Documento con Excepcion ${code}. ${description}`;
                console.log(message);

            } else {
                
                console.log('Tiene el Tag: applicationResponse');
                // verifica el statusCode
                /******************** 185 - 199 */
                if(envelope_recibido.getElementsByTagName('statusCode').length > 0){

                    let statusCode = envelope_recibido.getElementsByTagName('statusCode').item(0).firstChild.nodeValue;
    
                    if(statusCode == '98' || statusCode == '0098' ){
                        code = '0098';
                        description = "Pendiente";
                        message = `Documento Pendiente.`;
                    }
                    // aqui debería retornar con un status de pendientes.

                    // cambiar la forma en la que recibe la respuesta del otro lado
                }else {
                    /***** */
                    if(envelope_recibido.getElementsByTagName('applicationResponse').item(0).firstChild){
                        var zip_en_base64 = envelope_recibido.getElementsByTagName('applicationResponse').item(0).firstChild.nodeValue;
                        
                        // Guardar el zip (decodificandolo de base64 previamente)
                        fs.writeFileSync(path.join(__dirname, '..', 'data', 'd_xml_cdr', 'R-' + nombreXML + '.zip'), zip_en_base64, { encoding: 'base64' });
                        let zip_decode = Buffer.from(zip_en_base64, 'base64').toString('utf8');
        
                        // Leer el contenido del ZIP (guardado previamente)
                        const zip = fs.readFileSync(path.join(__dirname, '..', 'data', 'd_xml_cdr', 'R-' + nombreXML + '.zip'));
                        const zipFile = new AdmZip(zip);
        
                        let zipEntries = zipFile.getEntries();
                        let respuesta;
        
                        zipEntries.forEach((entry) => {
        
                            if (entry.entryName == 'R-' + nombreXML + '.xml'){
                                
                                // Contenido del ZIP (parseado en formato XML)
                                respuesta = DOMParser.parseFromString(zipFile.readAsText(entry), 'text/xml');
                                result = XMLSerializer.serializeToString(respuesta);
        
                                buffCDR = Buffer(zipFile.readAsText(entry));
                                buffCDRB64 = buffCDR.toString('base64');
                                // Validacion de tags
                                if(respuesta.getElementsByTagName('cbc:ResponseCode') && respuesta.getElementsByTagName('cbc:Description')){
        
                                    code = respuesta.getElementsByTagName('cbc:ResponseCode').item(0).firstChild.nodeValue;
                                    description = respuesta.getElementsByTagName('cbc:Description').item(0).firstChild.nodeValue;
                                    
                                    // aqui va la busqueda del string

                                    if(respuesta.getElementsByTagName('cbc:Note') && respuesta.getElementsByTagName('cbc:Note').item(0)){
                                        obs = `observacion: ${ respuesta.getElementsByTagName('cbc:Note').item(0).firstChild.nodeValue }`;
                                        description = description + '. ' + obs;
                                    }

                                    /* La respuesta deberia tener el ResponseCode, Description */
                                    if(code == 0){
                                        // * ESTADO ACEPTADO (0)
            
                                        message = `Documento Aceptado. ${description}. CDR Recibido R-${nombreXML}.zip. ${ obs }`;
                                        console.log(message);
            
                                    }else {
                                        // * ESTADO RECHAZADO (2000-3999)
                                        message = `Documento Rechazado. ${description}. Con codigo ${code}`;
                                        console.log(message);
            
                                    }                
                                }else{
        
                                    message = 'Error en la estructura del CDR';
                                    console.log(message);
                                }
                                
                            }
                        });
                    } else{
                        code = '0098';
                        description = "Pendiente";
                        message = `Documento Pendiente.`;
                    }
                }
            }
        } else {

            message = `Error de conexion. Response Status= ${response.status}`;
            console.log(message);
        }
                
        res.send({
            'timestamp': Date.now(),
            'status': 'success',
            'code': code,
            'description': description,
            'result': result,
            'cdr': cdr
        });

    } catch (error) {
        console.log('-----ERROR:---------------------------------------------------------');
        console.log(error);
        // validar que exista error.response ******
        let msg = "Error previo a la facturacion";
        let code = 1;

        if(error.response) {
            msg = error.response.statusText;
            code = error.response.status;

            if(error.response.data){
                var envelope_recibido = DOMParser.parseFromString(error.response.data, 'text/xml');
                var errorResponse = envelope_recibido.getElementsByTagName('faultstring');
                var errorCode = envelope_recibido.getElementsByTagName('faultcode');
                if(errorResponse.item(0) && errorResponse.item(0).firstChild.nodeValue) {
                    msg = errorResponse.item(0).firstChild.nodeValue;
                }
                if(errorCode.item(0) && errorCode.item(0).firstChild.nodeValue){
                    code = errorCode.item(0).firstChild.nodeValue;
                }
            }
        } else if(error.response && error.response.data){
            var envelope_recibido = DOMParser.parseFromString(error.response.data, 'text/xml');
            var errorResponse = envelope_recibido.getElementsByTagName('faultstring');
            var errorCode = envelope_recibido.getElementsByTagName('faultcode');
            if(errorResponse.item(0) && errorResponse.item(0).firstChild.nodeValue) {
                msg = errorResponse.item(0).firstChild.nodeValue;
            }
            if(errorCode.item(0) && errorCode.item(0).firstChild.nodeValue){
                code = errorCode.item(0).firstChild.nodeValue;
            }
        }

        res.send({
            'timestamp': Date.now(),
            'message': msg,
            'code': code,
            'description': msg,
        });
    }
})

// resumen diario - anulaciones
/*
    tipo: RA / RC
    fecha: yyyy-mm-dd
*/
router.post('/resumen/:tipo/:fecha', authMiddleware, async (req, res) => {
    const conn = req.app.get('db');

    try {
        let referencia = DateTime.fromISO(req.params.fecha);
        let inicio = referencia.set({ hour: 0, minute: 0, second: 0});
        let fin = referencia.set({ hour: 23, minute: 59, second: 59});
        let fecha_referencia = referencia.toFormat("yyyy-MM-dd");
        let inicio_datetime = inicio.toFormat("yyyy-MM-dd' 'HH:mm:ss");
        let fin_datetime = fin.toFormat("yyyy-MM-dd' 'HH:mm:ss");

        let today = DateTime.now().toUTC().minus({hours: 5});
        let day = today.toFormat("yyyyMMdd");
        let fecha_emision = today.toFormat("yyyy-MM-dd");
        let hora_emision = today.toFormat("HH:mm:ss");
        let inicio_correlativo = today.set({ hour: 0, minute: 0, second: 0});
        let fin_correlativo = today.set({ hour: 23, minute: 59, second: 59});


        // busca las ventas en el rango definido, con envio diferido y con status no enviado, status definido como 1 por que se registran los comprobante
        let sql;
        if(req.params.tipo == "RC"){
            sql = `SELECT id, codigo_tipo_documento, CONCAT(serie, '-', correlativo) as identificador, 1 as status, bu_cliente_tipo_documento as cliente_tipo_documento, bu_cliente_numero_documento as cliente_numero_documento, total as valor_total, igv, total_antes_de_impuestos, total_de_impuestos, moneda
            FROM ventas
            WHERE tipo_envio = 0
            AND status_envio = 0
            AND codigo_tipo_documento = "03"
            AND CONCAT(fecha_emision, ' ', hora_emision) BETWEEN "${inicio_datetime}" AND "${fin_datetime}"`;
        } else {
            sql = `SELECT id, codigo_tipo_documento, serie, correlativo, CONCAT(serie, '-', correlativo) as identificador, 1 as status, bu_cliente_tipo_documento as cliente_tipo_documento, bu_cliente_numero_documento as cliente_numero_documento, total as valor_total, igv, total_antes_de_impuestos, total_de_impuestos, moneda
            FROM ventas
            WHERE status_envio = 1
            AND accion_anulacion = 1
            AND codigo_tipo_documento = "01"
            AND CONCAT(fecha_emision, ' ', hora_emision) BETWEEN "${inicio_datetime}" AND "${fin_datetime}"`;
        }

        let ventas = await conn(sql);

        if(ventas.length > 0){
            let sql_c = `SELECT COALESCE(MAX(correlativo) + 1 , '1') as correlativo
            FROM resumenes
            WHERE serie = "${req.params.tipo }" AND CONCAT(fecha_emision, ' ', hora_emision) BETWEEN "${inicio_correlativo}" AND "${fin_correlativo}"`;
    
            let correlativo = await conn(sql_c);
    
            let comprobante = {
                'codigo_tipo_documento': req.params.tipo,
                'serie': day,
                'correlativo': correlativo[0].correlativo,
                'fecha_emision': fecha_emision,
                'fecha_referencia': fecha_referencia,
                'moneda': ventas[0].moneda,
                'detalle': ventas
            };
            let emisor = {
                'environment':req.environment,
                'codigo_tipo_documento_identidad': "6",
                'numero_documento': req.ruc,
                "razon_social": req.nombre_comercial,
                'direccion': req.direccion,
                'ubigeo': req.ubigeo,
                'distrito': req.distrito,
                'provincia': req.provincia,
                'departamento': req.departamento,
                'usuario_sol': req.secondary_user_name,
                'clave_sol': req.secondary_user_password,
                'certificado': req.certificate_filename,
                'certificado_password': req.certificate_password,
            }

            /**
             * * Al tratarse de un SEE (Envio desde el "sistema del contribuyente"). Se requiere de firma digital.
             * * En este caso "signature (=firmante)" = "emisor".
             */
            const signature = emisor;

            let nombreXML = emisor.numero_documento + '-' + comprobante.codigo_tipo_documento + '-' + comprobante.serie + '-' + comprobante.correlativo;

            let documentoXML;

            switch (comprobante.codigo_tipo_documento) {
                // ANEXO V > Catálogo No. 01: Código de Tipo de documento

                case 'RC': // Resumen de comprobantes
                    documentoXML = await xmlDoc_envio_resumen(emisor, signature, comprobante);
                    console.log('Tipo de Documento = Resumen de comprobantes');
                    break;

                case 'RA': // Resumen de anulaciones
                    documentoXML = await xmlDoc_envio_resumen_anulaciones(emisor, signature, comprobante);
                    console.log('Tipo de Documento = Resumen de anulaciones');
                    break;

                default:
                    response_message = {
                        "flash": "danger",
                        "msg": 'Codigo de Tipo de Documento No Valido'
                    }
                    console.log(response_message)
                    return res.send(response_message);
            }

            fs.writeFileSync(path.join(__dirname, '..', 'data', 'a_xml_sin_firma', nombreXML + '.xml'), documentoXML);

            /**
             * Firmar XML
             */
            let firmadoXML = await xmlSign(nombreXML, emisor.certificado, emisor.certificado_password, comprobante.serie, comprobante.correlativo);
            fs.writeFileSync(path.join(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.xml'), firmadoXML);

            let buffFirmado = Buffer(firmadoXML);
            let xmlFirmadoB64 = buffFirmado.toString('base64');

            /**
             * Comprimir XML
             */
            const zipFile = new AdmZip();
            zipFile.addLocalFile(path.resolve(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.xml'));
            fs.writeFileSync(path.resolve(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.zip'), zipFile.toBuffer());
            console.log(`Archivo ${nombreXML} guardado (comprimido)`);

            /**
             * Empaquetar: "Aplicar envelope"
             */
            let envelope = await xmlEnvelopeResumenes(nombreXML, emisor);
            console.log(`Archivo ${nombreXML} empaquetado (No guardado)`);

            /**
             * Obtener el ticket
             */
            let config = {
                method: 'post',
                url: req.environment === "produccion" ? wsdl.produccion.url_1 : wsdl.beta.url_1,
                headers: {
                    'Content-Type': 'application/xml'
                },
                data: envelope
            };
            console.log('Envio no realizado');

            let code = '';
            let description = '';
            let message = '';

            let buffCDR = '';
            let buffCDRB64 = '';
            let ticket_num = '';
    
            let response = await axios(config);

            if(response.status == 200){
                console.log(`Comunicacion satisfactoria. Response Status= ${response.status}`)
    
                var envelope_recibido = DOMParser.parseFromString(response.data, 'text/xml');
                var ticket = envelope_recibido.getElementsByTagName('ticket');
    
                if(ticket.length == 0){
                    code = envelope_recibido.getElementsByTagName('faultcode').item(0).firstChild.nodeValue;
                    description = envelope_recibido.getElementsByTagName('faultstring').item(0).firstChild.nodeValue;
    
                    message = `Documento con Excepcion ${code}. ${description}`;
                    console.log(message);
    
                }else{
                    console.log('Tiene el Tag: ticket');
    
                    ticket_num = envelope_recibido.getElementsByTagName('ticket').item(0).firstChild.nodeValue;

                }
            } else {
                message = `Error de conexion. Response Status= ${response.status}`;
                console.log(message);
            }

            /*
                validar si el codigo de respuesta es 98, significa que esta en espera y no actualiza nada
            */
    
            let row = {
                serie: day,
                correlativo: correlativo[0].correlativo,
                fecha_emision: fecha_emision,
                hora_emision: hora_emision,
                ticket: ticket_num,
                status_envio: 1, 
                codigo: code,
                mensaje: description.replace(/'/g, "").replace(/"/g, ""),
                xml: xmlFirmadoB64,
                cdr: buffCDRB64
            }
            if(code == 0){ // el comprobante fue aceptado
                flash = "success";
                message = message;
                row.status_envio = 1;
                
            } else {
                /**
                 *  valida el tipo de error
                 */  
                flash = "danger";
                message = message + '. Contactese con Soporte técnico.';
                row.status_envio = 0;
            }
            let comprobantes_array = [];
            for(var i = 0; i<ventas.length; i++){
                comprobantes_array.push(ventas[i].identificador); 
                let registro = await conn(`UPDATE ventas SET status_envio = ${row.status_envio}, codigo = "${row.codigo}", mensaje = "${row.mensaje}", xml = "${row.xml}", cdr = "${row.cdr}" WHERE id = ${ventas[i].id}`);
            }
            row.comprobantes= JSON.stringify(comprobantes_array);

            let tabla = await conn(`INSERT INTO resumenes SET ?`, row);

            response_message = {
                "flash": flash,
                "msg": message,
                "status_envio": row.status_envio,
                "data": row
            }
        } else {
            response_message = {
                "flash": "danger",
                "msg": "No hay comprobantes por enviar",
            }
        }

        res.send(response_message);

    } catch (error) {
        console.log('-----ERROR:---------------------------------------------------------');
        console.log(error);
        // validar que exista error.response ******

        res.send({
            'status': 'danger',
            'message': error,
        });
    }

});


router.post('/ticket', authMiddleware, async (req, res) => {

    const conn = req.app.get('db');

    try {

        let ticket = req.body.ticket;

        const emisor = {
            'environment':req.environment,
            'codigo_tipo_documento_identidad': "6",
            'numero_documento': req.ruc,
            "razon_social": req.nombre_comercial,
            'direccion': req.direccion,
            'pais': req.pais,
            'ubigeo': req.ubigeo,
            'distrito': req.distrito,
            'provincia': req.provincia,
            'departamento': req.departamento,
            'usuario_sol': req.secondary_user_name,
            'clave_sol': req.secondary_user_password,
            'certificado': req.certificate_filename,
            'certificado_password': req.certificate_password,
        }

        /**
         * Consultar ticket
         */

        // aplicar envelope
        let envelopeTicket = await xmlEnvelopeTickets(ticket, emisor);
        
        var ticket_config = {
            method: 'post',
            url: req.environment === "produccion" ? wsdl.produccion.url_1 : wsdl.beta.url_1,
            headers: { 
                'Content-Type': 'application/xml'
            },
            data : envelopeTicket
        };

        let code;
        let description;

        
        let responseTicket = await axios(ticket_config);
        if(responseTicket.status == 200){
            console.log(`Comunicacion satisfactoria. Response Status= ${responseTicket.status}`)

            var ticket_evelope_recibido = DOMParser.parseFromString(responseTicket.data, 'text/xml');
            var content = ticket_evelope_recibido.getElementsByTagName('content').item(0).firstChild.nodeValue;

            // no por content.length sino por statusCode 0 = Procesó correctamente, 98 = En proceso, 99 = proceso con errores. Solo cuando es 0 o 99 tiene content (zip de cdr)
            var statusCode = ticket_evelope_recibido.getElementsByTagName('statusCode').item(0).firstChild.nodeValue;

            if(statusCode == '98' || statusCode == '0098' ){
                code = 98;
                description = "Pendiente";
            } else if(statusCode == '99' || statusCode == '0099' ){
                code = 99;
                description = "Se procesó con errores";
            } else if(statusCode == '0' || statusCode == '0' ){
                code = 0;
                description = "Se procesó correctamente";
            } else {
                code = statusCode;
                description = ""
            }

            res.send({
                code: code,
                description: description,
                content: content
            })

        } else {
            message = `Error de conexion. Response Status= ${responseTicket.status}`;
            console.log(message);
        }
    } catch (error) {
        console.log('-----ERROR:---------------------------------------------------------');
        console.log(error);
        // validar que exista error.response ******

        res.send({
            'status': 'danger',
            'message': error,
        });
    }
})


router.post('/notas', authMiddleware, async (req, res) => {
    try{

        const emisor = {
            'environment':req.environment,
            'codigo_tipo_documento_identidad': "6",
            'numero_documento': req.ruc,
            "razon_social": req.nombre_comercial,
            'direccion': req.direccion,
            'pais': req.pais,
            'ubigeo': req.ubigeo,
            'distrito': req.distrito,
            'provincia': req.provincia,
            'departamento': req.departamento,
            'usuario_sol': req.secondary_user_name,
            'clave_sol': req.secondary_user_password,
            'certificado': req.certificate_filename,
            'certificado_password': req.certificate_password,
        }
        const cliente = req.body.cliente;
        const comprobante = req.body.comprobante;


        if (!emisor || (emisor && Object.keys(emisor).length == 0) ||
            !cliente || (cliente && Object.keys(cliente).length == 0) ||
            !comprobante || (comprobante && Object.keys(comprobante).length == 0)) {

            response_message = {
                "flash": "danger",
                "msg": 'req.body incompleto'
            }
            return res.send(response_message);
        }

        /**
         * * Al tratarse de un SEE (Envio desde el "sistema del contribuyente"). Se requiere de firma digital.
         * * En este caso "signature (=firmante)" = "emisor".
         */
        const signature = emisor;


        /**
         * Crear XML
         */
        let nombreXML = emisor.numero_documento + '-' + comprobante.codigo_tipo_documento + '-' + comprobante.serie + '-' + comprobante.correlativo;


        let documentoXML;

        switch (comprobante.codigo_tipo_documento) {
            // ANEXO V > Catálogo No. 01: Código de Tipo de documento

            case '07': // Nota de Credito
                documentoXML = await xmlDoc_nota_credito(emisor, signature, cliente, comprobante);
                console.log('Tipo de Documento = Nota de Credito');
                break;

            case '08': // Nota de Debito
                documentoXML = await xmlDoc_nota_debito(emisor, signature, cliente, comprobante);
                console.log('Tipo de Documento = Nota de Debito');
                break;

            default:
                response_message = {
                    "flash": "danger",
                    "msg": 'Codigo de Tipo de Documento No Valido'
                }
                console.log(response_message)
                return res.send(response_message);
                // throw new Error('Codigo de Tipo de Documento No Valido'); // ! esto debe ser un retorno limpio
                // break;
        }

        fs.writeFileSync(path.join(__dirname, '..', 'data', 'a_xml_sin_firma', nombreXML + '.xml'), documentoXML);

        console.log(`Archivo ${nombreXML} guardado (sin firma)`);

        /**
         * Firmar XML
         */

        let firmadoXML = await xmlSign(nombreXML, emisor.certificado, emisor.certificado_password, comprobante.serie, comprobante.correlativo);

        fs.writeFileSync(path.join(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.xml'), firmadoXML);
        console.log(`Archivo ${nombreXML} guardado (firmado)`);

        let buffFirmado = Buffer(firmadoXML);
        let xmlFirmadoB64 = buffFirmado.toString('base64');

        /**
         * Comprimir XML
         */
        const zipFile = new AdmZip();
        zipFile.addLocalFile(path.resolve(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.xml'));


        fs.writeFileSync(path.resolve(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.zip'), zipFile.toBuffer());
        console.log(`Archivo ${nombreXML} guardado (comprimido)`);

        /**
         * Empaquetar: "Aplicar envelope"
         */
        let envelope = await xmlEnvelope(nombreXML, zipFile.toBuffer().toString('base64'), emisor);
        let buffEnvelope = Buffer(envelope);
        let envelopeB64 = buffEnvelope.toString('base64');


        console.log(`Archivo ${nombreXML} empaquetado (No guardado)`);

        fs.writeFileSync(path.resolve(__dirname, '..', 'data', 'c_xml_envelopes', nombreXML + '.xml'), buffEnvelope);

        console.log(`Archivo ${nombreXML} envelope (guardado)`);

        var config = {
            method: 'post',
            url: emisor.environment === "produccion" ? wsdl.produccion.url_1 : wsdl.beta.url_1,
            headers: {
                'Content-Type': 'application/xml'
            },
            data: envelope
        };

        console.log('Envio no realizado');

        let response = await axios(config);

        console.log('Envio realizado');

        let code = '';
        let description = '';
        let obs = '';

        let buffCDR = '';
        let buffCDRB64 = '';
        let cdr = "";
        let result = "";

        if (response.status == 200) {
            console.log(`Comunicacion satisfactoria. Response Status= ${response.status}`)
            cdr = response.data;

            let envelope_recibido = DOMParser.parseFromString(response.data, 'text/xml');
            let applicationResponse = envelope_recibido.getElementsByTagName('applicationResponse');
            result = XMLSerializer.serializeToString(envelope_recibido);

            if (applicationResponse.length == 0) {
                // * EXCEPCION (0100-1999)
                /* separa los tipos de error Client o Server */

                code = envelope_recibido.getElementsByTagName('faultcode').item(0).firstChild.nodeValue;
                description = envelope_recibido.getElementsByTagName('faultstring').item(0).firstChild.nodeValue;

                
                message = `Documento con Excepcion ${code}. ${description}`;
                console.log(message);

            } else {
                
                console.log('Tiene el Tag: applicationResponse');
                // verifica el statusCode
                /******************** 185 - 199 */
                if(envelope_recibido.getElementsByTagName('statusCode').length > 0){

                    let statusCode = envelope_recibido.getElementsByTagName('statusCode').item(0).firstChild.nodeValue;
                    console.log('statusCode', statusCode, typeof statusCode)
    
                    if(statusCode == '98' || statusCode == '0098' ){
                        code = '0098';
                        description = "Pendiente";
                        message = `Documento Pendiente.`;
                    }
                }else {
                    if(envelope_recibido.getElementsByTagName('applicationResponse').item(0).firstChild){
                        var zip_en_base64 = envelope_recibido.getElementsByTagName('applicationResponse').item(0).firstChild.nodeValue;
                        
                        // Guardar el zip (decodificandolo de base64 previamente)
                        fs.writeFileSync(path.join(__dirname, '..', 'data', 'd_xml_cdr', 'R-' + nombreXML + '.zip'), zip_en_base64, { encoding: 'base64' });
                        let zip_decode = Buffer.from(zip_en_base64, 'base64').toString('utf8');
        
                        // Leer el contenido del ZIP (guardado previamente)
                        const zip = fs.readFileSync(path.join(__dirname, '..', 'data', 'd_xml_cdr', 'R-' + nombreXML + '.zip'));
                        const zipFile = new AdmZip(zip);
        
                        let zipEntries = zipFile.getEntries();
                        let respuesta;
        
                        zipEntries.forEach((entry) => {
        
                            if (entry.entryName == 'R-' + nombreXML + '.xml'){
                                
                                // Contenido del ZIP (parseado en formato XML)
                                respuesta = DOMParser.parseFromString(zipFile.readAsText(entry), 'text/xml');
                                result = XMLSerializer.serializeToString(respuesta);
        
                                buffCDR = Buffer(zipFile.readAsText(entry));
                                buffCDRB64 = buffCDR.toString('base64');
                                // Validacion de tags
                                if(respuesta.getElementsByTagName('cbc:ResponseCode') && respuesta.getElementsByTagName('cbc:Description')){
        
                                    code = respuesta.getElementsByTagName('cbc:ResponseCode').item(0).firstChild.nodeValue;
                                    description = respuesta.getElementsByTagName('cbc:Description').item(0).firstChild.nodeValue;
                                    
                                    // aqui va la busqueda del string

                                    if(respuesta.getElementsByTagName('cbc:Note') && respuesta.getElementsByTagName('cbc:Note').item(0)){
                                        obs = `observacion: ${ respuesta.getElementsByTagName('cbc:Note').item(0).firstChild.nodeValue }`;
                                        description = description + '. ' + obs;
                                    }

                                    /* La respuesta deberia tener el ResponseCode, Description */
                                    if(code == 0){
                                        // * ESTADO ACEPTADO (0)
            
                                        message = `Documento Aceptado. ${description}. CDR Recibido R-${nombreXML}.zip. ${ obs }`;
                                        console.log(message);
            
                                    }else {
                                        // * ESTADO RECHAZADO (2000-3999)
                                        message = `Documento Rechazado. ${description}. Con codigo ${code}`;
                                        console.log(message);
            
                                    }                
                                }else{
        
                                    message = 'Error en la estructura del CDR';
                                    console.log(message);
                                }
                                
                            }
                        });
                    } else{
                        code = '0098';
                        description = "Pendiente";
                        message = `Documento Pendiente.`;
                    }
                }
            }
        } else {

            message = `Error de conexion. Response Status= ${response.status}`;
            console.log(message);
        }
                
        res.send({
            'timestamp': Date.now(),
            'status': 'success',
            'code': code,
            'description': description,
            'result': result,
            'cdr': cdr,
            'xml': xmlFirmadoB64,
            'envelope': envelopeB64
        });

    } catch (error){
        console.log(error);

        response_message = {
            "flash": "danger",
            "msg": "Hubo un error, intente de nuevo mas tarde."
        }
        return response_message;
    }
})


module.exports = router;
