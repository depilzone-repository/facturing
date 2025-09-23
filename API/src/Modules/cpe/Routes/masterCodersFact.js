const express = require('express');
const router = express.Router();
const { Buffer } = require('buffer');

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const AdmZip = require('adm-zip');
var DOMParser = new (require('xmldom')).DOMParser;

let { xmlDoc, xmlEnvelope, xmlDoc_nota_credito } = require('../Library/xml');
const { xmlSign } = require('../Library/sign');
const { wsdl } = require('../Library/sunat/general');

const resource = 'main';


/**
 * Emite Facturas, Boletas, Notas de Credito y Notas de Debito hasta el envelope
 */

async function getEnvelope(emi, cli, com, user){

    try {
        let message = '';

        const emisor = emi;
        const cliente = cli;
        const comprobante = com;

        if (!emisor || (emisor && Object.keys(emisor).length == 0) ||
            !cliente || (cliente && Object.keys(cliente).length == 0) ||
            !comprobante || (comprobante && Object.keys(comprobante).length == 0)) {

            response_message = {
                "flash": "danger",
                "msg": 'Datos incompleto'
            }
            return response_message;
        }

        if(comprobante.total_a_pagar >= 700 && cliente.codigo_tipo_documento_identidad == "0"){
            response_message = {
                "flash": "danger",
                "msg": 'Para una venta por un monto mayor o igual a 700, el cliente no puede ser Público en General'
            }
            console.log(response_message)
            return response_message;
        }

        /**
         * Saca los datos faltantes del token
         */

        emisor.certificado = user.certificate_filename;
        emisor.certificado_password = user.certificate_password;
        emisor.usuario_sol = user.secondary_user_name;
        emisor.clave_sol = user.secondary_user_name_password;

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
                return response_message;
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

        console.log(`Archivo ${nombreXML} envelope (guardado)`);
        

        return {
            'flash': 'success',
            'timestamp': Date.now(),
            'message': message,
            'envelope': envelopeB64,
            'xml': xmlFirmadoB64,
        };



    } catch (error) {
        console.log('-----ERROR RUTA: envelope:--------------------------------------------------');
        console.log(error);

        response_message = {
            "flash": "danger",
            "msg": "Hubo un error al generar el Envelope, intente de nuevo mas tarde."
        }
        return response_message;
    }
}

async function getCDR(nombre_xml){

    const envelope1 = fs.readFileSync(path.join(__dirname, '..', 'data', 'c_xml_envelopes', nombre_xml + '.xml'), {encoding: 'utf8'});
    let buffEnvelope = Buffer(envelope1);
    let buffB64 = buffEnvelope.toString('base64');

    let test = Buffer.from(buffB64, 'base64');
    let envelope = test.toString('utf8');

    let config = {
        method: 'post',
        url: user.environment === "produccion" ? wsdl.produccion.url_1 : wsdl.beta.url_1,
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

    if (response.status == 200) {
        console.log(`Comunicacion satisfactoria. Response Status= ${response.status}`)

        var envelope_recibido = DOMParser.parseFromString(response.data, 'text/xml');
        var applicationResponse = envelope_recibido.getElementsByTagName('applicationResponse');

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


                var statusCode = envelope_recibido.getElementsByTagName('statusCode').item(0).firstChild.nodeValue;
                console.log('statusCode', statusCode, typeof statusCode)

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
                    // const zipFile = new AdmZip(zip_decode);
    
                    let zipEntries = zipFile.getEntries();
                    let respuesta;
    
                    zipEntries.forEach((entry) => {
    
                        if (entry.entryName == 'R-' + nombreXML + '.xml'){

                            
                            // Contenido del ZIP (parseado en formato XML)
                            respuesta = DOMParser.parseFromString(zipFile.readAsText(entry), 'text/xml');
    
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
            
    return ({
        'timestamp': Date.now(),
        "flash": 'success',
        'message': message,
        'code': code,
        'status': response.status,
        'description': description,
        'envelope': envelopeB64,
        'xml': xmlFirmadoB64,
        'cdr': buffCDRB64
    });

}

async function fullProcess(emi, cli, com, user){
    try {
        let message = '';

        const emisor = emi;
        const cliente = cli;
        const comprobante = com;

        if (!emisor || (emisor && Object.keys(emisor).length == 0) ||
            !cliente || (cliente && Object.keys(cliente).length == 0) ||
            !comprobante || (comprobante && Object.keys(comprobante).length == 0)) {

            response_message = {
                "flash": "danger",
                "msg": 'Datos incompleto'
            }
            console.log(response_message)
            return response_message;
        }

        if(comprobante.total_a_pagar >= 700 && cliente.codigo_tipo_documento_identidad == "0"){
            response_message = {
                "flash": "danger",
                "msg": 'Para una venta por un monto mayor o igual a 700, el cliente no puede ser Público en General'
            }
            console.log(response_message)
            return response_message;
        }

        /**
         * Saca los datos faltantes del token
         */

        emisor.certificado = user.certificate_filename;
        emisor.certificado_password = user.certificate_password;
        emisor.usuario_sol = user.secondary_user_name;
        emisor.clave_sol = user.secondary_user_name_password;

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
                return response_message;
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
        // let envelope = await xmlEnvelope(nombreXML, emisor);
        let buffEnvelope = Buffer(envelope);
        let envelopeB64 = buffEnvelope.toString('base64');

        fs.writeFileSync(path.resolve(__dirname, '..', 'data', 'c_xml_envelopes', nombreXML + '.xml'), buffEnvelope);
        
        console.log(`Archivo ${nombreXML} envelope (guardado)`);
        

        var config = {
            method: 'post',
            url: user.environment === "produccion" ? wsdl.produccion.url_1 : wsdl.beta.url_1,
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

        if (response.status == 200) {
            console.log(`Comunicacion satisfactoria. Response Status= ${response.status}`)

            var envelope_recibido = DOMParser.parseFromString(response.data, 'text/xml');
            var applicationResponse = envelope_recibido.getElementsByTagName('applicationResponse');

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


                    var statusCode = envelope_recibido.getElementsByTagName('statusCode').item(0).firstChild.nodeValue;
    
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
                        // const zipFile = new AdmZip(zip_decode);
        
                        let zipEntries = zipFile.getEntries();
                        let respuesta;
        
                        zipEntries.forEach((entry) => {
        
                            if (entry.entryName == 'R-' + nombreXML + '.xml'){

                                
                                // Contenido del ZIP (parseado en formato XML)
                                respuesta = DOMParser.parseFromString(zipFile.readAsText(entry), 'text/xml');
        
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
                
        return ({
            'timestamp': Date.now(),
            "flash": 'success',
            'message': message,
            'code': code,
            'status': response.status,
            'description': description,
            'envelope': envelopeB64,
            'xml': xmlFirmadoB64,
            'cdr': buffCDRB64
        });


    } catch (error) {
        console.log('-----ERROR RUTA: envelope:--------------------------------------------------');
        console.log(error);

        response_message = {
            "flash": "danger",
            "msg": "Hubo un error al generar el Envelope, intente de nuevo mas tarde."
        }
        return response_message;
    }
}


module.exports = router;

module.exports.getEnvelope = getEnvelope;
module.exports.getCDR = getCDR;
module.exports.fullProcess = fullProcess;
