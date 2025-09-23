const express = require('express');
const router = express.Router();

const path = require('path');

const pdfMake = require('pdfmake');
const { Buffer } = require('buffer');
const fs = require('fs');

let fonts = {
    'Roboto': {
        normal: path.join(__dirname, '..', 'public', 'fonts', 'Roboto', 'Roboto-Regular.ttf'),
        bold: path.join(__dirname, '..', 'public', 'fonts', 'Roboto', 'Roboto-Medium.ttf'),
        italics: path.join(__dirname, '..', 'public', 'fonts', 'Roboto', 'Roboto-Italic.ttf'),
        bolditalics: path.join(__dirname, '..', 'public', 'fonts', 'Roboto', 'Roboto-MediumItalic.ttf')
    },
    'OpenSans': {
        normal: path.join(__dirname, '..', 'public', 'fonts', 'Open_Sans', 'static', 'OpenSans', 'OpenSans-Regular.ttf'),
        bold: path.join(__dirname, '..', 'public', 'fonts', 'Open_Sans', 'static', 'OpenSans', 'OpenSans-Medium.ttf'),
        italics: path.join(__dirname, '..', 'public', 'fonts', 'Open_Sans', 'static', 'OpenSans', 'OpenSans-Italic.ttf'),
        bolditalics: path.join(__dirname, '..', 'public', 'fonts', 'Open_Sans', 'static', 'OpenSans', 'OpenSans-MediumItalic')
    }
};
const printer = new pdfMake(fonts);



function getPDF(emisor, cliente, comprobante, callback){

    try {

        const datos_empresa = emisor;
        const datos_cliente = cliente;
        const datos_comprobante = comprobante;

        if (!datos_empresa || (datos_empresa && Object.keys(datos_empresa).length == 0) ||
            !datos_cliente || (datos_cliente && Object.keys(datos_cliente).length == 0) ||
            !datos_comprobante || (datos_comprobante && Object.keys(datos_comprobante).length == 0)) {

            response_message = {
                "flash": "danger",
                "msg": 'Datos incompleto'
            }
            return res.send(response_message);
        }

        /**
         * Saca los datos faltantes del token
         */

        let tabla = [];
        let tablaCuotas = [];
        let margins = [ 20, 15, 20, 15 ];
        let cuotasJson = {
            text: "",
            style: 'header'
        };
        
        // obtiene el logo
        let logo_b64 = fs.readFileSync(path.join(__dirname, '..', 'data', 'logos', 'logo_default.png'), 'base64');
        let plantilla = datos_empresa.plantilla_boletas;
        
        if(datos_comprobante.codigo_tipo_documento == "07"){
            plantilla = datos_empresa.plantilla_nc;
            logo_b64 = fs.readFileSync(path.join(__dirname, '..', 'data', 'logos', 'logo_default2.png'), 'base64');
        }

        if(datos_comprobante.codigo_tipo_documento == "01"){
            plantilla = datos_empresa.plantilla_facturas;
        }

        
        let logo = "data:img/png;base64," + logo_b64;


        switch (plantilla) {
            case '0': // Modelo Ticket
                tabla.push(
                    [{text: 'PRODUCTO', style: ['tableHeader', 'firstColumn'], border: [false, true, false, true]}, {text: 'TOTAL', style: ['tableHeader', 'secondColumn'], border: [false, true, false, true]}]);
                for (let producto of datos_comprobante.detalle) {
                    let row = [{text: producto.descripcion + '\n[' + producto.cantidad + '] ' + producto.unidad + ' x ' + parseFloat(producto.precio_venta).toFixed(datos_empresa.cant_digitos), style: 'firstColumn', rowspan:2, border: [false, false, false, false]}, { text: parseFloat(producto.total).toFixed(datos_empresa.cant_digitos), style: 'secondColumn', border: [false, false, false, false]}];

                    tabla.push(row);
                    // Y concatenar los productos
                }
                tabla.push([{text: 'Op. Gravadas:', style: ['tableHeader', 'firstColumn'], border: [false, true, false, false], lineHeight: 0.5}, {text: datos_comprobante.total_opgravadas, style: ['secondColumn'], border: [false, true, false, false], lineHeight: 0.5}],					
                [{text: 'Op. Gratuitas:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.op_gratuitas, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Op. Exonerada:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.total_opexoneradas, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Op. Inafectas:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.total_opinafectas, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Total Dcto:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.dcto_total_no_afecta_bi, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'IGV 18.00%:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.igv, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Imp. Bolsa:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.icbper, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Total:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.total_a_pagar, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Efectivo:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.efectivo, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Cambio:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.cambio, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}]);

                if(datos_comprobante.cuotas.length > 0){
                    tablaCuotas.push([{text: '#', style: ['tableHeader']}, {text: 'Importe', style: ['tableHeader']}, {text: 'Vencimiento', style: ['tableHeader']}]);
    
                    for (let cuota of datos_comprobante.cuotas) {
                        let row_c = [{text: cuota.cuota}, { text: cuota.importe}, { text: cuota.vencimiento}];
    
                        tablaCuotas.push(row_c);
                    }

                    cuotasJson = {
                        margin: [0, 5],
                        table: {
                            widths: ['*', '*', '*'],
                            headerRows: 1,
                            body: tablaCuotas                                
                        },
                    }
                }

                var dd = {
                    pageSize: {
                        width: 226.77165354,
                        height: 'auto'
                    },
                    pageMargins: margins,
                    content: [
                        // titulo
                        {
                            image: 'snow',
                            width: 120,
                            style: 'imagen'
                        },
                        {
                            text: datos_empresa.nombre_comercial,
                            style: 'header'
                        },
                        {
                            text: datos_empresa.direccion,
                            style: 'header'
                        },
                        {
                            text: datos_empresa.numero_documento,
                            style: 'header'
                        },
                        {
                            text: datos_empresa.departamento + '-' + datos_empresa.provincia + '-' + datos_empresa.distrito,
                            style: 'header'
                        },
                        {
                            text: 'Telf / Movil: ' + datos_empresa.telefono,
                            style: 'header'
                        },
                        {
                            text: datos_comprobante.tipo_documento,
                            style: 'header'
                        },
                        {
                            text: datos_comprobante.serie + '-' + datos_comprobante.correlativo,
                            style: 'header'
                        },
                        // cliente
                        {
                            columns: [
                                {
                                    text: 'Cli:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_cliente.numero_documento,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: ' ',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_cliente.razon_social,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'Dir:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_cliente.direccion,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        
                        {
                            columns: [
                                {
                                    text: 'Caja:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.caja_nombre,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'Ven:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.vendedor_nombre,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'Fecha:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.fecha_emision + ' ' + datos_comprobante.hora_emision,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'F. Pago:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.forma_de_pago,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'Obs:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.observaciones,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            margin: [0, 5],
                            table: {
                                widths: ['*', 30],
                                headerRows: 1,
                                body: tabla,                                
                            },
                            //layout: 'headerLineOnly'
                        },
                        cuotasJson,
                        {
                            text: 'Esta es una representacion impresa de la ' + datos_comprobante.tipo_documento + ', visita: https://mastercoders.com',
                            style: 'footer'
                        },
                        { qr: `${datos_empresa.numero_documento} | ${datos_comprobante.tipo_documento} | ${datos_comprobante.serie} | ${datos_comprobante.correlativo} | ${datos_comprobante.igv} | ${datos_comprobante.total_a_pagar} | ${datos_comprobante.fecha_emision} | ${datos_cliente.codigo_tipo_documento_identidad} | ${datos_cliente.numero_documento}`, style:'qr', fit: '121.732', eccLevel: 'Q', margin: 10}, // 5cm
                        {
                            text: datos_empresa.nombre_comercial + ', ' + datos_empresa.mensaje,
                            style: 'footer'
                        },
                        
                    ],
                    images: {
                        snow: logo
                    },
                    styles: {
                        imagen: {
                            alignment: 'center',
                            margin: [5, 5]
                        },
                        header: {
                            fontSize: 8,
                            bold: true,
                            alignment: 'center'
                        },
                        subheader_1: {
                            
                            fontSize: 8,
                            bold: true
                        },
                        subheader_2: {
                            fontSize: 8,
                            alignment: "left"
                        },
                        tableHeader: {
                            bold: true,
                            color: 'black'
                        },
                        firstColumn: {
                            fontSize: 8
                        },
                        secondColumn: {
                            alignment: 'right',
                            fontSize: 8
                        },
                        footer: {
                            alignment: 'center'
                        },
                        qr: {
                            alignment: 'center',
                            margin: [5,10,5,10]
                        }
                        
                    },
                    defaultStyle: {
                        fontSize: 8
                    }
                };

                break;

            case '1': // Modelo A4 Horizontal
                tabla.push(
                    [{text: 'ITEM', style: ['tableHeader', 'firstColumn']}, {text: 'PRODUCTO', style: ['tableHeader', 'firstColumn']}, {text: 'UNIDAD', style: ['tableHeader', 'secondColumn']}, {text: 'CANTIDAD', style: ['tableHeader', 'secondColumn']}, {text: 'P. UNIT', style: ['tableHeader', 'secondColumn']}, {text: 'DSCTO.', style: ['tableHeader', 'secondColumn']}, {text: 'IGV', style: ['tableHeader', 'secondColumn']}, {text: 'TOTAL', style: ['tableHeader', 'secondColumn']}]);
                for (let producto of datos_comprobante.detalle) {
                    let row = [
                        {text: producto.item},
                        {text: producto.descripcion},
                        {text: producto.unidad}, 
                        {text: producto.cantidad},
                        {text: parseFloat(producto.precio_venta).toFixed(datos_empresa.cant_digitos)},
                        {text: parseFloat(producto.dcto_item_no_afecta_bi).toFixed(datos_empresa.cant_digitos)},
                        {text: parseFloat(producto.igv).toFixed(datos_empresa.cant_digitos)},
                        {text: parseFloat(producto.total).toFixed(datos_empresa.cant_digitos)}
                    ];

                    tabla.push(row);
                }

                if(datos_comprobante.cuotas.length > 0){
                    tablaCuotas.push([{text: '#', style: ['tableHeader']}, {text: 'Importe', style: ['tableHeader']}, {text: 'Vencimiento', style: ['tableHeader']}]);
    
                    for (let cuota of datos_comprobante.cuotas) {
                        let row_c = [{text: cuota.cuota}, { text: cuota.importe}, { text: cuota.vencimiento}];
    
                        tablaCuotas.push(row_c);
                    }

                    cuotasJson = {
                        margin: [0, 5],
                        table: {
                            widths: ['*', '*', '*'],
                            headerRows: 1,
                            body: tablaCuotas                                
                        },
                    }
                }

                var dd = {
                    pageSize: 'A4',
                    pageOrientation: 'landscape',
                    pageMargins: [ 20, 10, 20, 10 ],
                    content: [
                        {
                            columns: [
                                { 
                                    image: 'snow',
                                    width: 180,
                                    style: 'imagen'
                                },
                                {
                                    width: 480,
                                    stack: [
                                        { text: datos_empresa.nombre_comercial, style: 'header' },
                                        { text: datos_empresa.numero_documento, style: 'subheader' },
                                        { text: datos_empresa.departamento + '-' + datos_empresa.provincia + '-' + datos_empresa.distrito, style: 'small' },
                                        { text: 'Telf / Movi: ' + datos_empresa.telefono, style: 'small' },
                                        { text: datos_empresa.direccion, style: 'small' },
                                    ],
                                },{
                                    width: '*',
                                    stack: [
                                        { text: datos_comprobante.tipo_documento, style: 'header' },
                                        { text: datos_comprobante.serie + '-' + datos_comprobante.correlativo, style: 'header' },
                                        { text: 'FECHA:', style: 'subheader' },
                                        { text: datos_comprobante.fecha_emision + '\n' + datos_comprobante.hora_emision, style: 'subheader' },
                                    ]
                                }
                            ]
                        },
                        { text: '\n', bold: true },
                        {canvas: [ { type: 'line', x1: 0, y1: 0, x2: 760, y2: 0, lineWidth: 1 } ]},
                        { text: '\n', bold: true },
                        { text: 'CLIENTE: ' + datos_cliente.razon_social + ' - ' + datos_cliente.numero_documento + ' Dir: ' + datos_cliente.direccion, style: 'centered' },
                        { text: '\n', bold: true },
                        {
                            table: {
                                widths: [50, 70, 50, 80, 80, 100, 60, 70, 50, 200],
                                body: [
                                    [   {text: "Caja: ", bold: true}, {text: datos_comprobante.caja},
                                        {text: "Cajero: ", bold: true}, {text: datos_comprobante.vendedor},
                                        {text: "Vencimiento: ", bold: true}, {text: datos_comprobante.fecha_vencimiento},
                                        {text: "F. Pago: ", bold: true}, {text: datos_comprobante.forma_de_pago},
                                        {text: "Obs: ", bold: true}, {text: datos_comprobante.observaciones},
                                    ],
                                ],
                            },
                            layout: 'noBorders'
                        },
                        
                        { text: '\n', bold: true },
                        
                        {
                            style: 'tableExample',
                            table: {
                                headerRows: 1,
                                widths: ['auto', '*', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
                                body: tabla
                            }
                            
                        },
                        { text: '\n', bold: true },
                        { text: '\n', bold: true },
                        {
                            columns: [
                                {
                                    table: {
                                        widths: [150, 80],
                                        body: [
                                            ['Total Dcto', datos_comprobante.dcto_total_no_afecta_bi],
                                            ['Op. Gravadas', datos_comprobante.total_opgravadas],
                                            ['Op. Exoneradas', datos_comprobante.total_opexoneradas],
                                            ['Op. Inafectas', datos_comprobante.total_opinafectas],
                                            ['IGV 18%', datos_comprobante.igv],
                                            ['Imp.Bolsa', datos_comprobante.icbper],
                                            ['Total', datos_comprobante.total_a_pagar]
                                        ]
                                    },
                                    margin: [0, 10, 0, 0]
                                },
                                cuotasJson,
                                {
                                    margin: [0, 10, 0, 0],
                                    stack:[
                                    { text: 'Esta es una representacion impresa de la ' + datos_comprobante.tipo_documento + ', visita: https://mastercoders.com'},
                                    { qr: `${datos_empresa.numero_documento} | ${datos_comprobante.tipo_documento} | ${datos_comprobante.serie} | ${datos_comprobante.correlativo} | ${datos_comprobante.igv} | ${datos_comprobante.total_a_pagar} | ${datos_comprobante.fecha_emision} | ${datos_cliente.codigo_tipo_documento_identidad} | ${datos_cliente.numero_documento}`, style: "qr", fit: 140, eccLevel: "Q", margin: 10 },
                                    { text: datos_empresa.nombre_comercial + ', ' + datos_empresa.mensaje, alignment: 'center' }
                                    ]
                                    
                                }
                            ]
                        },
                    ],
                    styles: {
                        imagen: {
                            alignment: 'center',
                            margin: [5, 5]
                        },
                        header: { fontSize: 16, bold: true, alignment: 'center' },
                        subheader: { fontSize: 12, bold: true, alignment: 'center' },
                        small: { fontSize: 10, alignment: 'center' },
                        centered: { fontSize: 12, alignment: 'center' },
                        qr: {
                            alignment: 'center',
                            margin: [5,10,5,10]
                        }
                    },
                    images: {
                        snow: logo
                    }
                }

                break;

            default:
                tabla.push(
                    [{text: 'PRODUCTO', style: ['tableHeader', 'firstColumn'], border: [false, true, false, true]}, {text: 'TOTAL', style: ['tableHeader', 'secondColumn'], border: [false, true, false, true]}]);
                for (let producto of datos_comprobante.detalle) {
                    let row = [{text: producto.descripcion + '\n[' + producto.cantidad + '] ' + producto.unidad + ' x ' + parseFloat(producto.precio_venta).toFixed(datos_empresa.cant_digitos), style: 'firstColumn', rowspan:2, border: [false, false, false, false]}, { text: parseFloat(producto.total).toFixed(datos_empresa.cant_digitos), style: 'secondColumn', border: [false, false, false, false]}];

                    tabla.push(row);
                    // Y concatenar los productos
                    //tabla += `[{text: ${producto.descripcion} '\n[ ${producto.cantidad} ] ${producto.unidad} x ${parseFloat(producto.precio_venta).toFixed(datos_empresa.cant_digitos)}, style: 'firstColumn', rowspan:2, border: [false, false, false, false]}, { text: ${parseFloat(producto.total).toFixed(datos_empresa.cant_digitos)}, style: 'secondColumn', border: [false, false, false, false]}]`;
                }
                tabla.push([{text: 'Op. Gravadas:', style: ['tableHeader', 'firstColumn'], border: [false, true, false, false], lineHeight: 0.5}, {text: datos_comprobante.total_opgravadas, style: ['secondColumn'], border: [false, true, false, false], lineHeight: 0.5}],					
                [{text: 'Op. Gratuitas:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.op_gratuitas, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Op. Exonerada:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.total_opexoneradas, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Op. Inafectas:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.total_opinafectas, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Total Dcto:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.dcto_total_no_afecta_bi, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'IGV 18.00%:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.igv, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Imp. Bolsa:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.icbper, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Total:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.total_a_pagar, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Efectivo:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.efectivo, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}],
                [{text: 'Cambio:', style: ['tableHeader', 'firstColumn'], border: [false, false, false, false], lineHeight: 0.5}, {text: datos_comprobante.cambio, style: ['secondColumn'], border: [false, false, false, false], lineHeight: 0.5}]);

                if(datos_comprobante.cuotas.length > 0){
                    tablaCuotas.push([{text: '#', style: ['tableHeader']}, {text: 'Importe', style: ['tableHeader']}, {text: 'Vencimiento', style: ['tableHeader']}]);
    
                    for (let cuota of datos_comprobante.cuotas) {
                        let row_c = [{text: cuota.cuota}, { text: cuota.importe}, { text: cuota.vencimiento}];
    
                        tablaCuotas.push(row_c);
                    }

                    cuotasJson = {
                        margin: [0, 5],
                        table: {
                            widths: ['*', '*', '*'],
                            headerRows: 1,
                            body: tablaCuotas                                
                        },
                    }
                }

                var dd = {
                    pageSize: {
                        width: 226.77165354,
                        height: 'auto'
                    },
                    pageMargins: margins,
                    content: [
                        // titulo
                        {
                            image: 'snow',
                            width: 120,
                            style: 'imagen'
                        },
                        {
                            text: datos_empresa.nombre_comercial,
                            style: 'header'
                        },
                        {
                            text: datos_empresa.direccion,
                            style: 'header'
                        },
                        {
                            text: datos_empresa.numero_documento,
                            style: 'header'
                        },
                        {
                            text: datos_empresa.departamento + '-' + datos_empresa.provincia + '-' + datos_empresa.distrito,
                            style: 'header'
                        },
                        {
                            text: 'Telf / Movil: ' + datos_empresa.telefono,
                            style: 'header'
                        },
                        {
                            text: datos_comprobante.tipo_documento,
                            style: 'header'
                        },
                        {
                            text: datos_comprobante.serie + '-' + datos_comprobante.correlativo,
                            style: 'header'
                        },
                        // cliente
                        {
                            columns: [
                                {
                                    text: 'Cli:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_cliente.numero_documento,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: ' ',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_cliente.razon_social,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'Dir:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_cliente.direccion,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        
                        {
                            columns: [
                                {
                                    text: 'Caja:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.caja_nombre,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'Ven:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.vendedor_nombre,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'Fecha:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.fecha_emision + ' ' + datos_comprobante.hora_emision,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'F. Pago:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.forma_de_pago,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            columns: [
                                {
                                    text: 'Obs:',
                                    style: 'subheader_1',
                                    width: 40
                                },
                                {
                                    text: datos_comprobante.observaciones,
                                    style: 'subheader_2'
                                },
                                
                            ]
                        },
                        {
                            margin: [0, 5],
                            table: {
                                widths: ['*', 30],
                                headerRows: 1,
                                body: tabla,                                
                            },
                            //layout: 'headerLineOnly'
                        },
                        cuotasJson,
                        {
                            text: 'Esta es una representacion impresa de la ' + datos_comprobante.tipo_documento + ', visita: https://mastercoders.com',
                            style: 'footer'
                        },
                        { qr: `${datos_empresa.numero_documento} | ${datos_comprobante.tipo_documento} | ${datos_comprobante.serie} | ${datos_comprobante.correlativo} | ${datos_comprobante.igv} | ${datos_comprobante.total_a_pagar} | ${datos_comprobante.fecha_emision} | ${datos_cliente.codigo_tipo_documento_identidad} | ${datos_cliente.numero_documento}`, style:'qr', fit: '121.732', eccLevel: 'Q', margin: 10}, // 5cm
                        {
                            text: datos_empresa.nombre_comercial + ', ' + datos_empresa.mensaje,
                            style: 'footer'
                        },
                        
                    ],
                    images: {
                        snow: logo
                    },
                    styles: {
                        imagen: {
                            alignment: 'center',
                            margin: [5, 5]
                        },
                        header: {
                            fontSize: 8,
                            bold: true,
                            alignment: 'center'
                        },
                        subheader_1: {
                            
                            fontSize: 8,
                            bold: true
                        },
                        subheader_2: {
                            fontSize: 8,
                            alignment: "left"
                        },
                        tableHeader: {
                            bold: true,
                            color: 'black'
                        },
                        firstColumn: {
                            fontSize: 8
                        },
                        secondColumn: {
                            alignment: 'right',
                            fontSize: 8
                        },
                        footer: {
                            alignment: 'center'
                        },
                        qr: {
                            alignment: 'center',
                            margin: [5,10,5,10]
                        }
                        
                    },
                    defaultStyle: {
                        fontSize: 8
                    }
                };
                break;
        }
      

        var doc = printer.createPdfKitDocument(dd);
        var chunks = [];

        doc.on('data', (chunk) => {
            chunks.push(chunk);
        });
    
        doc.on('end', () => {
            const result = Buffer.concat(chunks);
            callback(result);
        });
    
        doc.end();

    } catch (error) {
        console.log(error);
        return {
            'timestamp': Date.now(),
            'message': error.response
        };
    }

};






module.exports = router;

module.exports.getPDF = getPDF;