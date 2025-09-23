/**
 * ANEXO V Catálogo No. 05: Códigos de tipos de tributos
*/
const cat5_codigos_de_tipos_de_tributos = {
    'cod_1000': {
        'name_code': 'VAT',
        'category_code': 'S',
        'nombre_tributo': 'IGV'
    },
    'cod_9997': {
        'name_code': 'VAT',
        'category_code': 'E',
        'nombre_tributo': 'EXO'
    },
    'cod_9998': {
        'name_code': 'FRE',
        'category_code': 'O',
        'nombre_tributo': 'INA'
    }
}

/**
 * ANEXO V Catálogo No. 09: Códigos de tipo de nota de crédito electrónica
*/
const cat9_codigos_de_tipo_de_nota_de_credito = {
    '01': {
        'descripcion': 'Anulación de la operación'
    },
    '02': {
        'descripcion': 'Anulación por error en el RUC'
    },
    '03': {
        'descripcion': 'Corrección por error en la descripción'
    },
    '04': {
        'descripcion': 'Descuento global'
    },
    '05': {
        'descripcion': 'Descuento por ítem'
    },
    '06': {
        'descripcion': 'Devolución total'
    },
    '07': {
        'descripcion': 'Devolución por ítem'
    },
    '08': {
        'descripcion': 'Bonificación'
    },
    '09': {
        'descripcion': 'Disminución en el valor'
    },
    '10': {
        'descripcion': 'Otros Conceptos'
    },
    '11': {
        'descripcion': 'Ajustes de operaciones de exportación'
    },
    '12': {
        'descripcion': 'Ajustes afectos al IVAP'
    }
}

/**
 * ANEXO V Catálogo No. 10: Códigos de Tipo de nota de débito electrónica
*/
const cat10_codigos_de_tipo_de_nota_de_debito = {
    '01': {
        'descripcion': 'Intereses por mora'
    },
    '02':{
        'descripcion': 'Aumento en el valor'
    },
    '03': {
        'descripcion': 'Penalidades/ otros conceptos'
    },
    '10': {
        'descripcion': 'Ajustes de operaciones de exportación'
    },
    '11': {
        'descripcion': 'Ajustes afectos al IVAP'
    }
}

module.exports.cat5_codigos_de_tipos_de_tributos = cat5_codigos_de_tipos_de_tributos;
module.exports.cat9_codigos_de_tipo_de_nota_de_credito = cat9_codigos_de_tipo_de_nota_de_credito;
module.exports.cat10_codigos_de_tipo_de_nota_de_debito = cat10_codigos_de_tipo_de_nota_de_debito;