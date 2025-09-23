const cat51_codigo_de_tipo_de_operacion   = '0101';
const numero_de_anexo_del_establecimiento = '0000'; // si tienes mas de un local


const year = new Date().getFullYear();
let factor_icbper=0.20;

switch (year) {
    case 2019:
        factor_icbper = 0.10;
        break;

    case 2020:
        factor_icbper = 0.20;
        break;

    case 2021:
        factor_icbper = 0.30;
        break;

    case 2022:
        factor_icbper = 0.40;
        break;
           
    default:
        factor_icbper = 0.50;
        break;
}


/**
 * Servicios Web disponibles en Produccion y en Beta (Manual del Programador)
 */
    /**
     * url_1: Factura, Notas vinculadas, Servicios Públicos, Resumen Diario, Comunicación de Baja, Lotes de Facturas.
     * url_2: Retención y Percepción, Resumen de Reversión de comprobantes de percepción o retención.
     * url_3: Guía de Remisión Remitente Electrónica
     * *** SOLO PARA PRODUCCION 
     * url_4: Validez del comprobante
     * url_5: Obtener cdr y estatus del mismo // Esta versión sólo permite consultar facturas y notas de crédito y debito, que inicien con “F” 
     */

    const wsdl = {
        'produccion': {
            'url_1': 'https://e-factura.sunat.gob.pe/ol-ti-itcpfegem/billService', //?wsdl',
            'url_2': 'https://e-guiaremision.sunat.gob.pe/ol-ti-itemision-guia-gem/billService', //?wsdl'
            'url_3': 'https://e-factura.sunat.gob.pe/ol-ti-itemision-otroscpe-gem/billService', //?wsdl',
            'url_4': 'https://e-factura.sunat.gob.pe/ol-it-wsconsvalidcpe/billValidService?wsdl', 
            'url_5': 'https://e-factura.sunat.gob.pe/ol-it-wsconscpegem/billConsultService?wsdl'
        },
        'beta': {
            'url_1': 'https://e-beta.sunat.gob.pe/ol-ti-itcpfegem-beta/billService',  //?wsdl
            'url_2': 'https://e-beta.sunat.gob.pe/ol-ti-itemision-guia-gem-beta/billService',//?wsdl,
            'url_3': 'https://e-beta.sunat.gob.pe/ol-ti-itemision-otroscpe-gem-beta/billService' //?wsdl'
        }
    } 








module.exports.cat51_codigo_de_tipo_de_operacion    = cat51_codigo_de_tipo_de_operacion;
module.exports.numero_de_anexo_del_establecimiento  = numero_de_anexo_del_establecimiento;
module.exports.wsdl                                 = wsdl;
module.exports.factor_icbper                        = factor_icbper;

