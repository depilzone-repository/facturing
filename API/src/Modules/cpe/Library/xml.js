
const numeroALetras = require('./numeroALetras');
const fs            = require('fs');
const path          = require('path');

const { 
    cat5_codigos_de_tipos_de_tributos,
    cat9_codigos_de_tipo_de_nota_de_credito,
    cat10_codigos_de_tipo_de_nota_de_debito
}                                           = require('./sunat/anexo5');

const {
    cat51_codigo_de_tipo_de_operacion,
    numero_de_anexo_del_establecimiento
    // factor_icbper
}                                           = require('./sunat/general');


/**
 * Plantilla para la generacion de Boletas y Facturas
 */
async function xmlDoc(emisor, signature, cliente, comprobante) {

    /* 
        Al tratarse de un SEE (Envio desde el "sistema del contribuyente"). Se requiere de firma digital.
        En este caso "signature (=firmante)" = "emisor".
        signature = emisor;       

        En el caso de usar una PSE (Empresa proveedora de servicio) entonces, los datos de "signature" serian los datos de la "PSE"
    */

    if (!emisor.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        emisor.nombre_comercial = emisor.razon_social;
    }

    if (!cliente.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        cliente.nombre_comercial = cliente.razon_social;
    }

    comprobante.total_texto = numeroALetras(comprobante.total_a_pagar);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
    <Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2">
        <ext:UBLExtensions>
            <ext:UBLExtension>
                <ext:ExtensionContent />
            </ext:UBLExtension>
        </ext:UBLExtensions>
        <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
        <cbc:CustomizationID>2.0</cbc:CustomizationID>
        <cbc:ProfileID schemeName="Tipo de Operacion" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo51">${cat51_codigo_de_tipo_de_operacion}</cbc:ProfileID>
        <cbc:ID>${comprobante.serie}-${comprobante.correlativo}</cbc:ID>
        <cbc:IssueDate>${comprobante.fecha_emision}</cbc:IssueDate>
        <cbc:IssueTime>${comprobante.hora_emision}</cbc:IssueTime>
        <cbc:DueDate>${comprobante.fecha_vencimiento}</cbc:DueDate>
        <cbc:InvoiceTypeCode listAgencyName="PE:SUNAT" listName="Tipo de Documento" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo01" listID="${cat51_codigo_de_tipo_de_operacion}" name="Tipo de Operacion">${comprobante.codigo_tipo_documento}</cbc:InvoiceTypeCode>	
        <cbc:Note languageLocaleID="1000"><![CDATA[${comprobante.total_texto}]]></cbc:Note>
        <cbc:DocumentCurrencyCode listID="ISO 4217 Alpha" listName="Currency" listAgencyName="United Nations Economic Commission for Europe">${comprobante.moneda}</cbc:DocumentCurrencyCode>
        <cac:Signature>
            <cbc:ID>${signature.numero_documento}</cbc:ID>
            <cbc:Note><![CDATA[${signature.nombre_comercial}]]></cbc:Note>
            <cac:SignatoryParty>
                <cac:PartyIdentification>
                    <cbc:ID>${signature.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${signature.razon_social}]]></cbc:Name>
                </cac:PartyName>
            </cac:SignatoryParty>
            <cac:DigitalSignatureAttachment>
                <cac:ExternalReference>
                    <cbc:URI>#SignatureSP</cbc:URI>
                </cac:ExternalReference>
            </cac:DigitalSignatureAttachment>
        </cac:Signature>
        <cac:AccountingSupplierParty>
            <cac:Party>
                <cac:PartyIdentification>
                    <cbc:ID schemeID="${emisor.codigo_tipo_documento_identidad}" schemeName="Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${emisor.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${emisor.nombre_comercial}]]></cbc:Name>
                </cac:PartyName>
                <cac:PartyTaxScheme>
                    <cbc:RegistrationName><![CDATA[${emisor.razon_social}]]></cbc:RegistrationName>
                    <cbc:CompanyID schemeID="${emisor.codigo_tipo_documento_identidad}" schemeName="SUNAT:Identificador de Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${emisor.numero_documento}</cbc:CompanyID>
                    <cac:TaxScheme>
                        <cbc:ID schemeID="${emisor.codigo_tipo_documento_identidad}" schemeName="SUNAT:Identificador de Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${emisor.numero_documento}</cbc:ID>
                    </cac:TaxScheme>
                </cac:PartyTaxScheme>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${emisor.razon_social}]]></cbc:RegistrationName>
                    <cac:RegistrationAddress>
                        <cbc:ID schemeName="Ubigeos" schemeAgencyName="PE:INEI">${emisor.ubigeo}</cbc:ID>
                        <cbc:AddressTypeCode>${numero_de_anexo_del_establecimiento}</cbc:AddressTypeCode>
                        <cbc:CityName><![CDATA[${emisor.provincia}]]></cbc:CityName>
                        <cbc:CountrySubentity><![CDATA[${emisor.departamento}]]></cbc:CountrySubentity>
                        <cbc:District><![CDATA[${emisor.distrito}]]></cbc:District>
                        <cac:AddressLine>
                            <cbc:Line><![CDATA[${emisor.direccion}]]></cbc:Line>
                        </cac:AddressLine>
                        <cac:Country>
                            <cbc:IdentificationCode listID="ISO 3166-1" listAgencyName="United Nations Economic Commission for Europe" listName="Country">${emisor.pais}</cbc:IdentificationCode>
                        </cac:Country>
                    </cac:RegistrationAddress>
                </cac:PartyLegalEntity>
                <cac:Contact>
                    <cbc:Name><![CDATA[]]></cbc:Name>
                </cac:Contact>
            </cac:Party>
        </cac:AccountingSupplierParty>
        <cac:AccountingCustomerParty>
            <cac:Party>
                <cac:PartyIdentification>
                    <cbc:ID schemeID="${cliente.codigo_tipo_documento_identidad}" schemeName="Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${cliente.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${cliente.nombre_comercial}]]></cbc:Name>
                </cac:PartyName>
                <cac:PartyTaxScheme>
                    <cbc:RegistrationName><![CDATA[${cliente.razon_social}]]></cbc:RegistrationName>
                    <cbc:CompanyID schemeID="${cliente.codigo_tipo_documento_identidad}" schemeName="SUNAT:Identificador de Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${cliente.numero_documento}</cbc:CompanyID>
                    <cac:TaxScheme>
                        <cbc:ID schemeID="${cliente.codigo_tipo_documento_identidad}" schemeName="SUNAT:Identificador de Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${cliente.numero_documento}</cbc:ID>
                    </cac:TaxScheme>
                </cac:PartyTaxScheme>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${cliente.razon_social}]]></cbc:RegistrationName>
                    <cac:RegistrationAddress>`;
                    if(cliente.ubigeo != ""){
                        xml = xml + `<cbc:ID schemeName="Ubigeos" schemeAgencyName="PE:INEI">${cliente.ubigeo}</cbc:ID>`;
                    }
                    if(cliente.provincia != ""){
                        xml = xml + `<cbc:CityName><![CDATA[${cliente.provincia}]]></cbc:CityName>`;
                    }
                    if(cliente.departamento != ""){
                        xml = xml + `<cbc:CountrySubentity><![CDATA[${cliente.departamento}]]></cbc:CountrySubentity>`;
                    }
                    if(cliente.distrito != ""){
                        xml = xml + `<cbc:District><![CDATA[${cliente.distrito}]]></cbc:District>`;
                    }
                    xml = xml + `<cac:AddressLine>
                            <cbc:Line><![CDATA[${cliente.direccion}]]></cbc:Line>
                        </cac:AddressLine>
                        <cac:Country>
                            <cbc:IdentificationCode listID="ISO 3166-1" listAgencyName="United Nations Economic Commission for Europe" listName="Country">${cliente.pais}</cbc:IdentificationCode>
                        </cac:Country>
                    </cac:RegistrationAddress>
                </cac:PartyLegalEntity>
            </cac:Party>
        </cac:AccountingCustomerParty>
        <cac:PaymentTerms>
            <cbc:ID>FormaPago</cbc:ID>
            <cbc:PaymentMeansID>${comprobante.forma_de_pago}</cbc:PaymentMeansID>`;

            if(comprobante.forma_de_pago == 'Credito' && comprobante.cuotas.length > 0){
                xml = xml + `<cbc:Amount currencyID="${comprobante.moneda}">${comprobante.monto_de_credito}</cbc:Amount>`;
            }
            
        xml = xml + `</cac:PaymentTerms>`;

        if(comprobante.forma_de_pago == 'Credito' && comprobante.cuotas.length > 0 ){
            comprobante['cuotas'].forEach(function (valor, indice, array) {
                xml = xml + `<cac:PaymentTerms>
                    <cbc:ID>FormaPago</cbc:ID>
                    <cbc:PaymentMeansID>${valor.cuota}</cbc:PaymentMeansID>
                    <cbc:Amount currencyID="${comprobante.moneda}">${valor.importe}</cbc:Amount>
                    <cbc:PaymentDueDate>${valor.vencimiento}</cbc:PaymentDueDate>
                </cac:PaymentTerms>`;
            })
        }
        
        // se puede hacer la condicion con el motivo del descuento
        if(comprobante.dcto_global_afecta_bi > 0){
            xml = xml + `<cac:AllowanceCharge>
                <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
                <cbc:AllowanceChargeReasonCode listName="Cargo/descuento" listAgencyName="PE:SUNAT"
                listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo53">02</cbc:AllowanceChargeReasonCode>
                <cbc:MultiplierFactorNumeric>${comprobante.factor_dcto_global_afecta_bi}</cbc:MultiplierFactorNumeric>
                <cbc:Amount currencyID="${comprobante.moneda}">${comprobante.dcto_global_afecta_bi}</cbc:Amount>
                <cbc:BaseAmount currencyID="${comprobante.moneda}">${comprobante.total_opgravadas_sin_dcto}</cbc:BaseAmount>
            </cac:AllowanceCharge>`;
        }

        if(comprobante.dcto_global_no_afecta_bi > 0){
            xml = xml + `<cac:AllowanceCharge>
                <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
                <cbc:AllowanceChargeReasonCode listName="Cargo/descuento" listAgencyName="PE:SUNAT"
                listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo53">03</cbc:AllowanceChargeReasonCode>
                <cbc:Amount currencyID="${comprobante.moneda}">${comprobante.dcto_global_no_afecta_bi}</cbc:Amount>
            </cac:AllowanceCharge>`;
        }


        xml = xml + `<cac:TaxTotal>
            <cbc:TaxAmount currencyID="${comprobante.moneda}">${comprobante.total_de_impuestos}</cbc:TaxAmount>
            <cac:TaxSubtotal>
                <cbc:TaxableAmount currencyID="${comprobante.moneda}">${comprobante.total_opgravadas}</cbc:TaxableAmount>
                <cbc:TaxAmount currencyID="${comprobante.moneda}">${comprobante.igv}</cbc:TaxAmount>
                <cac:TaxCategory>
                    <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">S</cbc:ID>
                    <cac:TaxScheme>
                        <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">1000</cbc:ID>
                        <cbc:Name>IGV</cbc:Name>
                        <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                    </cac:TaxScheme>
                </cac:TaxCategory>
            </cac:TaxSubtotal>`;

    if (comprobante.total_opexoneradas > 0) {

        xml = xml + `<cac:TaxSubtotal>
                <cbc:TaxableAmount currencyID="${comprobante.moneda}">${comprobante.total_opexoneradas}</cbc:TaxableAmount>
                <cbc:TaxAmount currencyID="${comprobante.moneda}">0.00</cbc:TaxAmount>
                <cac:TaxCategory>
                   <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">E</cbc:ID>
                   <cac:TaxScheme>
                      <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">9997</cbc:ID>
                      <cbc:Name>EXO</cbc:Name>
                      <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                   </cac:TaxScheme>
                </cac:TaxCategory>
             </cac:TaxSubtotal>`;
    }

    if (comprobante.total_opinafectas > 0) {
        xml = xml + `<cac:TaxSubtotal>
                <cbc:TaxableAmount currencyID="${comprobante.moneda}">${comprobante.total_opinafectas}</cbc:TaxableAmount>
                <cbc:TaxAmount currencyID="${comprobante.moneda}">0.00</cbc:TaxAmount>
                <cac:TaxCategory>
                   <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">O</cbc:ID>
                   <cac:TaxScheme>
                      <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">9998</cbc:ID>
                      <cbc:Name>INA</cbc:Name>
                      <cbc:TaxTypeCode>FRE</cbc:TaxTypeCode>
                   </cac:TaxScheme>
                </cac:TaxCategory>
             </cac:TaxSubtotal>`;
    }

    if (comprobante.icbper > 0) {
        xml = xml + `<cac:TaxSubtotal>
                        <cbc:TaxAmount currencyID="${comprobante.moneda}">${comprobante.icbper}</cbc:TaxAmount>
                        <cac:TaxCategory>
                            <cac:TaxScheme>
                                <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">7152</cbc:ID>
                                <cbc:Name>ICBPER</cbc:Name>
                                <cbc:TaxTypeCode>OTH</cbc:TaxTypeCode>
                            </cac:TaxScheme>
                        </cac:TaxCategory>
                    </cac:TaxSubtotal>`;
    }

    xml = xml + `</cac:TaxTotal>
        <cac:LegalMonetaryTotal>
            <cbc:LineExtensionAmount currencyID="${comprobante.moneda}">${comprobante.total_antes_de_impuestos}</cbc:LineExtensionAmount>
            <cbc:TaxInclusiveAmount currencyID="${comprobante.moneda}">${comprobante.total_despues_de_impuestos}</cbc:TaxInclusiveAmount>
            <cbc:AllowanceTotalAmount currencyID="${comprobante.moneda}">${comprobante.dcto_total_no_afecta_bi}</cbc:AllowanceTotalAmount>
            <cbc:PayableAmount currencyID="${comprobante.moneda}">${comprobante.total_a_pagar}</cbc:PayableAmount>
        </cac:LegalMonetaryTotal>`;

    comprobante['detalle'].forEach(function (valor, indice, array) {
        let code = 'cod_'+ valor.codigo_tipo_tributo;
        let nombre_afectacion = cat5_codigos_de_tipos_de_tributos[code].nombre_tributo;
        let tipo_afectacion = cat5_codigos_de_tipos_de_tributos[code].name_code;
        let category_code = cat5_codigos_de_tipos_de_tributos[code].category_code;

        xml = xml + `<cac:InvoiceLine>
              <cbc:ID>${valor.item}</cbc:ID>
              <cbc:InvoicedQuantity unitCode="${valor.unidad}" unitCodeListID="UN/ECE rec 20" unitCodeListAgencyName="United Nations Economic Commission for Europe">${valor.cantidad}</cbc:InvoicedQuantity>
              <cbc:LineExtensionAmount currencyID="${comprobante.moneda}">${valor.valor_total}</cbc:LineExtensionAmount>
              <cac:PricingReference>
                 <cac:AlternativeConditionPrice>
                    <cbc:PriceAmount currencyID="${comprobante.moneda}">${valor.precio_lista}</cbc:PriceAmount>
                    <cbc:PriceTypeCode listName="Tipo de Precio" listAgencyName="PE:SUNAT" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo16">${valor.tipo_precio}</cbc:PriceTypeCode>
                 </cac:AlternativeConditionPrice>
              </cac:PricingReference>`;

            if(valor.dcto_item_afecta_bi > 0){
                xml = xml + `<cac:AllowanceCharge>
                    <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
                    <cbc:AllowanceChargeReasonCode listName="Cargo/descuento" listAgencyName="PE:SUNAT"
                    listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo53">00</cbc:AllowanceChargeReasonCode>
                    <cbc:MultiplierFactorNumeric>${valor.factor_dcto_item_afecta_bi}</cbc:MultiplierFactorNumeric>
                    <cbc:Amount currencyID="${comprobante.moneda}">${valor.dcto_item_afecta_bi}</cbc:Amount>
                    <cbc:BaseAmount currencyID="${comprobante.moneda}">${valor.valor_unitario}</cbc:BaseAmount>
                </cac:AllowanceCharge>`;
            }

            if(valor.dcto_item_no_afecta_bi > 0){
                xml = xml + `<cac:AllowanceCharge>
                    <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
                    <cbc:AllowanceChargeReasonCode listName="Cargo/descuento" listAgencyName="PE:SUNAT"
                    listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo53">01</cbc:AllowanceChargeReasonCode>
                    <cbc:Amount currencyID="${comprobante.moneda}">${valor.dcto_item_no_afecta_bi}</cbc:Amount>
                </cac:AllowanceCharge>`;
            }

            xml = xml + `<cac:TaxTotal>
                 <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.total_de_impuestos}</cbc:TaxAmount>
                 <cac:TaxSubtotal>
                    <cbc:TaxableAmount currencyID="${comprobante.moneda}">${valor.valor_total}</cbc:TaxableAmount>
                    <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.igv}</cbc:TaxAmount>
                    <cac:TaxCategory>
                        <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">${category_code}</cbc:ID>
                       <cbc:Percent>${valor.porcentaje_igv}</cbc:Percent>
                       <cbc:TaxExemptionReasonCode listAgencyName="PE:SUNAT" listName="Afectacion del IGV" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo07">${valor.codigo_tipo_afectacion}</cbc:TaxExemptionReasonCode>
                       <cac:TaxScheme>
                          <cbc:ID>${valor.codigo_tipo_tributo}</cbc:ID>
                          <cbc:Name>${nombre_afectacion}</cbc:Name>
                          <cbc:TaxTypeCode>${tipo_afectacion}</cbc:TaxTypeCode>
                       </cac:TaxScheme>
                    </cac:TaxCategory>
                 </cac:TaxSubtotal>`;

                 if(valor.icbper > 0){
                    xml = xml + `<cac:TaxSubtotal>
                           <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.icbper}</cbc:TaxAmount>
                           <cbc:BaseUnitMeasure unitCode="${valor.unidad}">${valor.cantidad}</cbc:BaseUnitMeasure>            
                           <cac:TaxCategory>
                                  <cbc:PerUnitAmount currencyID="${comprobante.moneda}">${comprobante.factor_icbper}</cbc:PerUnitAmount>
                                  <cac:TaxScheme>
                                        <cbc:ID>7152</cbc:ID>
                                        <cbc:Name>ICBPER</cbc:Name>
                                        <cbc:TaxTypeCode>OTH</cbc:TaxTypeCode>
                                  </cac:TaxScheme>
                           </cac:TaxCategory>
                    </cac:TaxSubtotal>`;          
                 }

            xml = xml + `</cac:TaxTotal>
              <cac:Item>
                 <cbc:Description><![CDATA[${valor.descripcion}]]></cbc:Description>
                 <cac:SellersItemIdentification>
                    <cbc:ID><![CDATA[${valor.codigo_producto_en_sistema}]]></cbc:ID>
                 </cac:SellersItemIdentification>`;

                if(valor.codigo_sunat != ''){
                    xml = xml + `<cac:CommodityClassification>
                       <cbc:ItemClassificationCode listID="UNSPSC" listAgencyName="GS1 US" listName="Item Classification">${valor.codigo_sunat}</cbc:ItemClassificationCode>
                   </cac:CommodityClassification>`;
                }
                
                xml = xml + `</cac:Item>
              <cac:Price>
                 <cbc:PriceAmount currencyID="${comprobante.moneda}">${valor.valor_unitario}</cbc:PriceAmount>
              </cac:Price>
           </cac:InvoiceLine>`;
    });

    xml = xml + `</Invoice>`;

    return xml;

}

/**
 * Plantilla para la generacion de Notas de Credito y Debito
 */
async function xmlDoc_nota_credito(emisor, signature, cliente, comprobante) {

    if (!emisor.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        emisor.nombre_comercial = emisor.razon_social;
    }

    if (!cliente.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        cliente.nombre_comercial = cliente.razon_social;
    }

    comprobante.total_texto = numeroALetras(comprobante.total_a_pagar);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
    <CreditNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ccts="urn:un:unece:uncefact:documentation:2" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2" xmlns:qdt="urn:oasis:names:specification:ubl:schema:xsd:QualifiedDatatypes-2" xmlns:sac="urn:sunat:names:specification:ubl:peru:schema:xsd:SunatAggregateComponents-1" xmlns:udt="urn:un:unece:uncefact:data:specification:UnqualifiedDataTypesSchemaModule:2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
        <ext:UBLExtensions>
            <ext:UBLExtension>
                <ext:ExtensionContent/>
            </ext:UBLExtension>
        </ext:UBLExtensions>
        <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
        <cbc:CustomizationID>2.0</cbc:CustomizationID>
        <cbc:ID>${comprobante.serie}-${comprobante.correlativo}</cbc:ID>
        <cbc:IssueDate>${comprobante.fecha_emision}</cbc:IssueDate>
        <cbc:IssueTime>${comprobante.hora_emision}</cbc:IssueTime>
        <cbc:DocumentCurrencyCode listID="ISO 4217 Alpha" listName="Currency" listAgencyName="United Nations Economic Commission for Europe">${comprobante.moneda}</cbc:DocumentCurrencyCode>
        <cac:DiscrepancyResponse>
            <cbc:ReferenceID>${comprobante.reference_doc.serie}-${comprobante.reference_doc.correlativo}</cbc:ReferenceID>
            <cbc:ResponseCode>${comprobante.reference_doc.cod_tipo_de_nota}</cbc:ResponseCode>
            <cbc:Description><![CDATA[${cat9_codigos_de_tipo_de_nota_de_credito[comprobante.reference_doc.cod_tipo_de_nota].descripcion}]]></cbc:Description>
        </cac:DiscrepancyResponse>
        <cac:BillingReference>
            <cac:InvoiceDocumentReference>
                <cbc:ID>${comprobante.reference_doc.serie}-${comprobante.reference_doc.correlativo}</cbc:ID>
                <cbc:DocumentTypeCode>${comprobante.reference_doc.codigo_tipo_documento}</cbc:DocumentTypeCode>
            </cac:InvoiceDocumentReference>
        </cac:BillingReference>
        <cac:Signature>
            <cbc:ID>${signature.numero_documento}</cbc:ID>
            <cbc:Note><![CDATA[${signature.nombre_comercial}]]></cbc:Note>
            <cac:SignatoryParty>
                <cac:PartyIdentification>
                    <cbc:ID>${signature.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${signature.razon_social}]]></cbc:Name>
                </cac:PartyName>
            </cac:SignatoryParty>
            <cac:DigitalSignatureAttachment>
                <cac:ExternalReference>
                    <cbc:URI>#SignatureSP</cbc:URI>
                </cac:ExternalReference>
            </cac:DigitalSignatureAttachment>
        </cac:Signature>
        <cac:AccountingSupplierParty>
            <cac:Party>
                <cac:PartyIdentification>
                    <cbc:ID schemeID="${emisor.codigo_tipo_documento_identidad}" schemeName="Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${emisor.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${emisor.nombre_comercial}]]></cbc:Name>
                </cac:PartyName>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${emisor.razon_social}]]></cbc:RegistrationName>
                    <cac:RegistrationAddress>
                        <cbc:ID schemeName="Ubigeos" schemeAgencyName="PE:INEI">${emisor.ubigeo}</cbc:ID>
                        <cbc:AddressTypeCode>${numero_de_anexo_del_establecimiento}</cbc:AddressTypeCode>
                        <cbc:CityName><![CDATA[${emisor.provincia}]]></cbc:CityName>
                        <cbc:CountrySubentity><![CDATA[${emisor.departamento}]]></cbc:CountrySubentity>
                        <cbc:District><![CDATA[${emisor.distrito}]]></cbc:District>
                        <cac:AddressLine>
                            <cbc:Line><![CDATA[${emisor.direccion}]]></cbc:Line>
                        </cac:AddressLine>
                        <cac:Country>
                            <cbc:IdentificationCode listID="ISO 3166-1" listAgencyName="United Nations Economic Commission for Europe" listName="Country">${emisor.pais}</cbc:IdentificationCode>
                        </cac:Country>
                    </cac:RegistrationAddress>
                </cac:PartyLegalEntity>
            </cac:Party>
        </cac:AccountingSupplierParty>
        <cac:AccountingCustomerParty>
            <cac:Party>
                <cac:PartyIdentification>
                    <cbc:ID schemeID="${cliente.codigo_tipo_documento_identidad}" schemeName="Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${cliente.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${cliente.razon_social}]]></cbc:RegistrationName>
                    <cac:RegistrationAddress>`;
                    if(cliente.ubigeo != ""){
                        xml = xml + `<cbc:ID schemeName="Ubigeos" schemeAgencyName="PE:INEI">${cliente.ubigeo}</cbc:ID>`;
                    }
                    if(cliente.provincia != ""){
                        xml = xml + `<cbc:CityName><![CDATA[${cliente.provincia}]]></cbc:CityName>`;
                    }
                    if(cliente.departamento != ""){
                        xml = xml + `<cbc:CountrySubentity><![CDATA[${cliente.departamento}]]></cbc:CountrySubentity>`;
                    }
                    if(cliente.distrito != ""){
                        xml = xml + `<cbc:District><![CDATA[${cliente.distrito}]]></cbc:District>`;
                    }
                    xml = xml + `<cac:AddressLine>
                            <cbc:Line><![CDATA[${cliente.direccion}]]></cbc:Line>
                        </cac:AddressLine>
                        <cac:Country>
                            <cbc:IdentificationCode listID="ISO 3166-1" listAgencyName="United Nations Economic Commission for Europe" listName="Country">${cliente.pais}</cbc:IdentificationCode>
                        </cac:Country>
                    </cac:RegistrationAddress>
                </cac:PartyLegalEntity>
            </cac:Party>
        </cac:AccountingCustomerParty>
        <cac:TaxTotal>
            <cbc:TaxAmount currencyID="${comprobante.moneda}">${comprobante.total_de_impuestos}</cbc:TaxAmount>
            <cac:TaxSubtotal>
                <cbc:TaxableAmount currencyID="${comprobante.moneda}">${comprobante.total_opgravadas}</cbc:TaxableAmount>
                <cbc:TaxAmount currencyID="${comprobante.moneda}">${comprobante.igv}</cbc:TaxAmount>
                <cac:TaxCategory>
                    <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">S</cbc:ID>
                    <cac:TaxScheme>
                        <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">1000</cbc:ID>
                        <cbc:Name>IGV</cbc:Name>
                        <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                    </cac:TaxScheme>
                </cac:TaxCategory>
            </cac:TaxSubtotal>`;

        if (comprobante.total_opexoneradas > 0) {
            xml = xml + `<cac:TaxSubtotal>
                    <cbc:TaxableAmount currencyID="${comprobante.moneda}">${comprobante.total_opexoneradas}</cbc:TaxableAmount>
                    <cbc:TaxAmount currencyID="${comprobante.moneda}">0.00</cbc:TaxAmount>
                    <cac:TaxCategory>
                    <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">E</cbc:ID>
                    <cac:TaxScheme>
                        <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">9997</cbc:ID>
                        <cbc:Name>EXO</cbc:Name>
                        <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                    </cac:TaxScheme>
                    </cac:TaxCategory>
                </cac:TaxSubtotal>`;
        }

        if (comprobante.total_opinafectas > 0) {
            xml = xml + `<cac:TaxSubtotal>
                    <cbc:TaxableAmount currencyID="${comprobante.moneda}">${comprobante.total_opinafectas}</cbc:TaxableAmount>
                    <cbc:TaxAmount currencyID="${comprobante.moneda}">0.00</cbc:TaxAmount>
                    <cac:TaxCategory>
                    <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">O</cbc:ID>
                    <cac:TaxScheme>
                        <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">9998</cbc:ID>
                        <cbc:Name>INA</cbc:Name>
                        <cbc:TaxTypeCode>FRE</cbc:TaxTypeCode>
                    </cac:TaxScheme>
                    </cac:TaxCategory>
                </cac:TaxSubtotal>`;
        }

        if (comprobante.icbper > 0) {
            xml = xml + `<cac:TaxSubtotal>
                            <cbc:TaxAmount currencyID="${comprobante.moneda}">${comprobante.icbper}</cbc:TaxAmount>
                            <cac:TaxCategory>
                                <cac:TaxScheme>
                                    <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">7152</cbc:ID>
                                    <cbc:Name>ICBPER</cbc:Name>
                                    <cbc:TaxTypeCode>OTH</cbc:TaxTypeCode>
                                </cac:TaxScheme>
                            </cac:TaxCategory>
                        </cac:TaxSubtotal>`;
        }

    xml = xml + `</cac:TaxTotal>
        <cac:LegalMonetaryTotal>
            <cbc:PayableAmount currencyID="${comprobante.moneda}">${comprobante.total_a_pagar}</cbc:PayableAmount>
        </cac:LegalMonetaryTotal>`;

        comprobante['detalle'].forEach(function (valor, indice, array) {
            let code = 'cod_'+ valor.codigo_tipo_tributo;
            let nombre_afectacion = cat5_codigos_de_tipos_de_tributos[code].nombre_tributo;
            let tipo_afectacion = cat5_codigos_de_tipos_de_tributos[code].name_code;
            let category_code = cat5_codigos_de_tipos_de_tributos[code].category_code;
    
            xml = xml + `<cac:CreditNoteLine>
                  <cbc:ID>${valor.item}</cbc:ID>
                  <cbc:CreditedQuantity unitCode="${valor.unidad}" unitCodeListID="UN/ECE rec 20" unitCodeListAgencyName="United Nations Economic Commission for Europe">${valor.cantidad}</cbc:CreditedQuantity>
                  <cbc:LineExtensionAmount currencyID="${comprobante.moneda}">${valor.valor_total}</cbc:LineExtensionAmount>
                  <cac:PricingReference>
                     <cac:AlternativeConditionPrice>
                        <cbc:PriceAmount currencyID="${comprobante.moneda}">${valor.precio_lista}</cbc:PriceAmount>
                        <cbc:PriceTypeCode listName="Tipo de Precio" listAgencyName="PE:SUNAT" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo16">${valor.tipo_precio}</cbc:PriceTypeCode>
                     </cac:AlternativeConditionPrice>
                  </cac:PricingReference>`;
    
                if(valor.dcto_item_afecta_bi > 0){
                    xml = xml + `<cac:AllowanceCharge>
                        <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
                        <cbc:AllowanceChargeReasonCode listName="Cargo/descuento" listAgencyName="PE:SUNAT"
                        listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo53">00</cbc:AllowanceChargeReasonCode>
                        <cbc:MultiplierFactorNumeric>${valor.factor_dcto_item_afecta_bi}</cbc:MultiplierFactorNumeric>
                        <cbc:Amount currencyID="${comprobante.moneda}">${valor.dcto_item_afecta_bi}</cbc:Amount>
                        <cbc:BaseAmount currencyID="${comprobante.moneda}">${valor.valor_unitario}</cbc:BaseAmount>
                    </cac:AllowanceCharge>`;
                }
    
                if(valor.dcto_item_no_afecta_bi > 0){
                    xml = xml + `<cac:AllowanceCharge>
                        <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
                        <cbc:AllowanceChargeReasonCode listName="Cargo/descuento" listAgencyName="PE:SUNAT"
                        listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo53">01</cbc:AllowanceChargeReasonCode>
                        <cbc:Amount currencyID="${comprobante.moneda}">${valor.dcto_item_no_afecta_bi}</cbc:Amount>
                    </cac:AllowanceCharge>`;
                }
    
                xml = xml + `<cac:TaxTotal>
                     <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.total_de_impuestos}</cbc:TaxAmount>
                     <cac:TaxSubtotal>
                        <cbc:TaxableAmount currencyID="${comprobante.moneda}">${valor.valor_total}</cbc:TaxableAmount>
                        <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.igv}</cbc:TaxAmount>
                        <cac:TaxCategory>
                            <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">${category_code}</cbc:ID>
                           <cbc:Percent>${valor.porcentaje_igv}</cbc:Percent>
                           <cbc:TaxExemptionReasonCode listAgencyName="PE:SUNAT" listName="Afectacion del IGV" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo07">${valor.codigo_tipo_afectacion}</cbc:TaxExemptionReasonCode>
                           <cac:TaxScheme>
                              <cbc:ID>${valor.codigo_tipo_tributo}</cbc:ID>
                              <cbc:Name>${nombre_afectacion}</cbc:Name>
                              <cbc:TaxTypeCode>${tipo_afectacion}</cbc:TaxTypeCode>
                           </cac:TaxScheme>
                        </cac:TaxCategory>
                     </cac:TaxSubtotal>`;
    
                     if(valor.icbper > 0){
                        xml = xml + `<cac:TaxSubtotal>
                               <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.icbper}</cbc:TaxAmount>
                               <cbc:BaseUnitMeasure unitCode="${valor.unidad}">${valor.cantidad}</cbc:BaseUnitMeasure>            
                               <cac:TaxCategory>
                                      <cbc:PerUnitAmount currencyID="${comprobante.moneda}">${comprobante.factor_icbper}</cbc:PerUnitAmount>
                                      <cac:TaxScheme>
                                            <cbc:ID>7152</cbc:ID>
                                            <cbc:Name>ICBPER</cbc:Name>
                                            <cbc:TaxTypeCode>OTH</cbc:TaxTypeCode>
                                      </cac:TaxScheme>
                               </cac:TaxCategory>
                        </cac:TaxSubtotal>`;          
                     }
    
                xml = xml + `</cac:TaxTotal>
                  <cac:Item>
                    <cbc:Description><![CDATA[${valor.descripcion}]]></cbc:Description>
                    <cac:SellersItemIdentification>
                        <cbc:ID><![CDATA[${valor.codigo_producto_en_sistema}]]></cbc:ID>
                    </cac:SellersItemIdentification>`;
    
                    if(valor.codigo_sunat != ''){
                        xml = xml + `<cac:CommodityClassification>
                            <cbc:ItemClassificationCode listID="UNSPSC" listAgencyName="GS1 US" listName="Item Classification">${valor.codigo_sunat}</cbc:ItemClassificationCode>
                        </cac:CommodityClassification>`;
                    }
                 
                 xml = xml + `</cac:Item>
                  <cac:Price>
                     <cbc:PriceAmount currencyID="${comprobante.moneda}">${valor.valor_unitario}</cbc:PriceAmount>
                  </cac:Price>
               </cac:CreditNoteLine>`;
        });
        xml = xml + `</CreditNote>`;

    return xml;
}

async function xmlDoc_nota_debito(emisor, signature, cliente, comprobante) {
    if (!emisor.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        emisor.nombre_comercial = emisor.razon_social;
    }

    if (!cliente.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        cliente.nombre_comercial = cliente.razon_social;
    }

    comprobante.total_texto = numeroALetras(comprobante.total_a_pagar);


    xml = `<?xml version="1.0" encoding="UTF-8"?>
    <DebitNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:DebitNote-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ccts="urn:un:unece:uncefact:documentation:2" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2" xmlns:qdt="urn:oasis:names:specification:ubl:schema:xsd:QualifiedDatatypes-2" xmlns:sac="urn:sunat:names:specification:ubl:peru:schema:xsd:SunatAggregateComponents-1" xmlns:udt="urn:un:unece:uncefact:data:specification:UnqualifiedDataTypesSchemaModule:2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"> 
        <ext:UBLExtensions>
            <ext:UBLExtension>
                <ext:ExtensionContent/>
            </ext:UBLExtension>
        </ext:UBLExtensions>
        <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
        <cbc:CustomizationID>2.0</cbc:CustomizationID>
        <cbc:ID>${comprobante.serie}-${comprobante.correlativo}</cbc:ID>
        <cbc:IssueDate>${comprobante.fecha_emision}</cbc:IssueDate>
        <cbc:IssueTime>${comprobante.hora_emision}</cbc:IssueTime>
        <cbc:DocumentCurrencyCode listID="ISO 4217 Alpha" listName="Currency" listAgencyName="United Nations Economic Commission for Europe">${comprobante.moneda}</cbc:DocumentCurrencyCode>
        <cac:DiscrepancyResponse>
            <cbc:ReferenceID>${comprobante.reference_doc.serie}-${comprobante.reference_doc.correlativo}</cbc:ReferenceID>
            <cbc:ResponseCode>${comprobante.reference_doc.cod_tipo_de_nota}</cbc:ResponseCode>
            <cbc:Description><![CDATA[${cat9_codigos_de_tipo_de_nota_de_credito[comprobante.reference_doc.cod_tipo_de_nota]}]]></cbc:Description>
        </cac:DiscrepancyResponse>
        <cac:BillingReference>
            <cac:InvoiceDocumentReference>
                <cbc:ID>${comprobante.reference_doc.serie}-${comprobante.reference_doc.correlativo}</cbc:ID>
                <cbc:DocumentTypeCode>${comprobante.reference_doc.codigo_tipo_documento}</cbc:DocumentTypeCode>
            </cac:InvoiceDocumentReference>
        </cac:BillingReference>
        <cac:Signature>
            <cbc:ID>${signature.numero_documento}</cbc:ID>
            <cbc:Note><![CDATA[${signature.nombre_comercial}]]></cbc:Note>
            <cac:SignatoryParty>
                <cac:PartyIdentification>
                    <cbc:ID>${signature.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${signature.razon_social}]]></cbc:Name>
                </cac:PartyName>
            </cac:SignatoryParty>
            <cac:DigitalSignatureAttachment>
                <cac:ExternalReference>
                    <cbc:URI>#SignatureSP</cbc:URI>
                </cac:ExternalReference>
            </cac:DigitalSignatureAttachment>
        </cac:Signature>
        <cac:AccountingSupplierParty>
            <cac:Party>
                <cac:PartyIdentification>
                    <cbc:ID schemeID="${emisor.codigo_tipo_documento_identidad}" schemeName="Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${emisor.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${emisor.nombre_comercial}]]></cbc:Name>
                </cac:PartyName>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${emisor.razon_social}]]></cbc:RegistrationName>
                    <cac:RegistrationAddress>
                        <cbc:ID schemeName="Ubigeos" schemeAgencyName="PE:INEI">${emisor.ubigeo}</cbc:ID>
                        <cbc:AddressTypeCode>${numero_de_anexo_del_establecimiento}</cbc:AddressTypeCode>
                        <cbc:CityName><![CDATA[${emisor.provincia}]]></cbc:CityName>
                        <cbc:CountrySubentity><![CDATA[${emisor.departamento}]]></cbc:CountrySubentity>
                        <cbc:District><![CDATA[${emisor.distrito}]]></cbc:District>
                        <cac:AddressLine>
                            <cbc:Line><![CDATA[${emisor.direccion}]]></cbc:Line>
                        </cac:AddressLine>
                        <cac:Country>
                            <cbc:IdentificationCode listID="ISO 3166-1" listAgencyName="United Nations Economic Commission for Europe" listName="Country">${emisor.pais}</cbc:IdentificationCode>
                        </cac:Country>
                    </cac:RegistrationAddress>
                </cac:PartyLegalEntity>
            </cac:Party>
        </cac:AccountingSupplierParty>
        <cac:AccountingCustomerParty>
            <cac:Party>
                <cac:PartyIdentification>
                    <cbc:ID schemeID="${cliente.codigo_tipo_documento_identidad}" schemeName="Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${cliente.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${cliente.razon_social}]]></cbc:RegistrationName>
                    <cac:RegistrationAddress>`;
                    if(cliente.ubigeo != ""){
                        xml = xml + `<cbc:ID schemeName="Ubigeos" schemeAgencyName="PE:INEI">${cliente.ubigeo}</cbc:ID>`;
                    }
                    if(cliente.provincia != ""){
                        xml = xml + `<cbc:CityName><![CDATA[${cliente.provincia}]]></cbc:CityName>`;
                    }
                    if(cliente.departamento != ""){
                        xml = xml + `<cbc:CountrySubentity><![CDATA[${cliente.departamento}]]></cbc:CountrySubentity>`;
                    }
                    if(cliente.distrito != ""){
                        xml = xml + `<cbc:District><![CDATA[${cliente.distrito}]]></cbc:District>`;
                    }
                    xml = xml + `<cac:AddressLine>
                            <cbc:Line><![CDATA[${cliente.direccion}]]></cbc:Line>
                        </cac:AddressLine>
                        <cac:Country>
                            <cbc:IdentificationCode listID="ISO 3166-1" listAgencyName="United Nations Economic Commission for Europe" listName="Country">${cliente.pais}</cbc:IdentificationCode>
                        </cac:Country>
                    </cac:RegistrationAddress>
                </cac:PartyLegalEntity>
            </cac:Party>
        </cac:AccountingCustomerParty>
        <cac:TaxTotal>
            <cbc:TaxAmount currencyID="${comprobante.moneda}">${comprobante.total_de_impuestos}</cbc:TaxAmount>
            <cac:TaxSubtotal>
                <cbc:TaxableAmount currencyID="${comprobante.moneda}">${comprobante.total_opgravadas}</cbc:TaxableAmount>
                <cbc:TaxAmount currencyID="${comprobante.moneda}">${comprobante.igv}</cbc:TaxAmount>
                <cac:TaxCategory>
                    <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">S</cbc:ID>
                    <cac:TaxScheme>
                        <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">1000</cbc:ID>
                        <cbc:Name>IGV</cbc:Name>
                        <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                    </cac:TaxScheme>
                </cac:TaxCategory>
            </cac:TaxSubtotal>`;

        if (comprobante.total_opexoneradas > 0) {
            xml = xml + `<cac:TaxSubtotal>
                    <cbc:TaxableAmount currencyID="${comprobante.moneda}">${comprobante.total_opexoneradas}</cbc:TaxableAmount>
                    <cbc:TaxAmount currencyID="${comprobante.moneda}">0.00</cbc:TaxAmount>
                    <cac:TaxCategory>
                    <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">E</cbc:ID>
                    <cac:TaxScheme>
                        <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">9997</cbc:ID>
                        <cbc:Name>EXO</cbc:Name>
                        <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                    </cac:TaxScheme>
                    </cac:TaxCategory>
                </cac:TaxSubtotal>`;
        }

        if (comprobante.total_opinafectas > 0) {
            xml = xml + `<cac:TaxSubtotal>
                    <cbc:TaxableAmount currencyID="${comprobante.moneda}">${comprobante.total_opinafectas}</cbc:TaxableAmount>
                    <cbc:TaxAmount currencyID="${comprobante.moneda}">0.00</cbc:TaxAmount>
                    <cac:TaxCategory>
                    <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">O</cbc:ID>
                    <cac:TaxScheme>
                        <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">9998</cbc:ID>
                        <cbc:Name>INA</cbc:Name>
                        <cbc:TaxTypeCode>FRE</cbc:TaxTypeCode>
                    </cac:TaxScheme>
                    </cac:TaxCategory>
                </cac:TaxSubtotal>`;
        }

        if (comprobante.icbper > 0) {
            xml = xml + `<cac:TaxSubtotal>
                            <cbc:TaxAmount currencyID="${comprobante.moneda}">${comprobante.icbper}</cbc:TaxAmount>
                            <cac:TaxCategory>
                                <cac:TaxScheme>
                                    <cbc:ID schemeID="UN/ECE 5153" schemeAgencyID="6">7152</cbc:ID>
                                    <cbc:Name>ICBPER</cbc:Name>
                                    <cbc:TaxTypeCode>OTH</cbc:TaxTypeCode>
                                </cac:TaxScheme>
                            </cac:TaxCategory>
                        </cac:TaxSubtotal>`;
        }
        xml = xml + `</cac:TaxTotal>
        <cac:RequestedMonetaryTotal>
            <cbc:PayableAmount currencyID="${comprobante.moneda}">${comprobante.total_a_pagar}</cbc:PayableAmount>
        </cac:RequestedMonetaryTotal>`;

        comprobante['detalle'].forEach(function (valor, indice, array) {
            let code = 'cod_'+ valor.codigo_tipo_tributo;
            let nombre_afectacion = cat5_codigos_de_tipos_de_tributos[code].nombre_tributo;
            let tipo_afectacion = cat5_codigos_de_tipos_de_tributos[code].name_code;
            let category_code = cat5_codigos_de_tipos_de_tributos[code].category_code;
    
            xml = xml + `<cac:DebitNoteLine>
                  <cbc:ID>${valor.item}</cbc:ID>
                  <cbc:DebitedQuantity unitCode="${valor.unidad}" unitCodeListID="UN/ECE rec 20" unitCodeListAgencyName="United Nations Economic Commission for Europe">${valor.cantidad}</cbc:DebitedQuantity>
                  <cbc:LineExtensionAmount currencyID="${comprobante.moneda}">${valor.valor_total}</cbc:LineExtensionAmount>
                  <cac:PricingReference>
                     <cac:AlternativeConditionPrice>
                        <cbc:PriceAmount currencyID="${comprobante.moneda}">${valor.precio_lista}</cbc:PriceAmount>
                        <cbc:PriceTypeCode listName="Tipo de Precio" listAgencyName="PE:SUNAT" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo16">${valor.tipo_precio}</cbc:PriceTypeCode>
                     </cac:AlternativeConditionPrice>
                  </cac:PricingReference>`;
    
                if(valor.dcto_item_afecta_bi > 0){
                    xml = xml + `<cac:AllowanceCharge>
                        <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
                        <cbc:AllowanceChargeReasonCode listName="Cargo/descuento" listAgencyName="PE:SUNAT"
                        listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo53">00</cbc:AllowanceChargeReasonCode>
                        <cbc:MultiplierFactorNumeric>${valor.factor_dcto_item_afecta_bi}</cbc:MultiplierFactorNumeric>
                        <cbc:Amount currencyID="${comprobante.moneda}">${valor.dcto_item_afecta_bi}</cbc:Amount>
                        <cbc:BaseAmount currencyID="${comprobante.moneda}">${valor.valor_unitario}</cbc:BaseAmount>
                    </cac:AllowanceCharge>`;
                }
    
                if(valor.dcto_item_no_afecta_bi > 0){
                    xml = xml + `<cac:AllowanceCharge>
                        <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
                        <cbc:AllowanceChargeReasonCode listName="Cargo/descuento" listAgencyName="PE:SUNAT"
                        listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo53">01</cbc:AllowanceChargeReasonCode>
                        <cbc:Amount currencyID="${comprobante.moneda}">${valor.dcto_item_no_afecta_bi}</cbc:Amount>
                    </cac:AllowanceCharge>`;
                }
    
                xml = xml + `<cac:TaxTotal>
                     <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.total_de_impuestos}</cbc:TaxAmount>
                     <cac:TaxSubtotal>
                        <cbc:TaxableAmount currencyID="${comprobante.moneda}">${valor.valor_total}</cbc:TaxableAmount>
                        <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.igv}</cbc:TaxAmount>
                        <cac:TaxCategory>
                            <cbc:ID schemeID="UN/ECE 5305" schemeName="Tax Category Identifier" schemeAgencyName="United Nations Economic Commission for Europe">${category_code}</cbc:ID>
                           <cbc:Percent>${valor.porcentaje_igv}</cbc:Percent>
                           <cbc:TaxExemptionReasonCode listAgencyName="PE:SUNAT" listName="Afectacion del IGV" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo07">${valor.codigo_tipo_afectacion}</cbc:TaxExemptionReasonCode>
                           <cac:TaxScheme>
                              <cbc:ID>${valor.codigo_tipo_tributo}</cbc:ID>
                              <cbc:Name>${nombre_afectacion}</cbc:Name>
                              <cbc:TaxTypeCode>${tipo_afectacion}</cbc:TaxTypeCode>
                           </cac:TaxScheme>
                        </cac:TaxCategory>
                     </cac:TaxSubtotal>`;
    
                     if(valor.icbper > 0){
                        xml = xml + `<cac:TaxSubtotal>
                               <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.icbper}</cbc:TaxAmount>
                               <cbc:BaseUnitMeasure unitCode="${valor.unidad}">${valor.cantidad}</cbc:BaseUnitMeasure>            
                               <cac:TaxCategory>
                                      <cbc:PerUnitAmount currencyID="${comprobante.moneda}">${comprobante.factor_icbper}</cbc:PerUnitAmount>
                                      <cac:TaxScheme>
                                            <cbc:ID>7152</cbc:ID>
                                            <cbc:Name>ICBPER</cbc:Name>
                                            <cbc:TaxTypeCode>OTH</cbc:TaxTypeCode>
                                      </cac:TaxScheme>
                               </cac:TaxCategory>
                        </cac:TaxSubtotal>`;          
                     }
    
                xml = xml + `</cac:TaxTotal>
                  <cac:Item>
                    <cbc:Description><![CDATA[${valor.descripcion}]]></cbc:Description>
                    <cac:SellersItemIdentification>
                        <cbc:ID><![CDATA[${valor.codigo_producto_en_sistema}]]></cbc:ID>
                    </cac:SellersItemIdentification>`;
    
                    if(valor.codigo_sunat != ''){
                        xml = xml + `<cac:CommodityClassification>
                            <cbc:ItemClassificationCode listID="UNSPSC" listAgencyName="GS1 US" listName="Item Classification">${valor.codigo_sunat}</cbc:ItemClassificationCode>
                        </cac:CommodityClassification>`;
                    }
                    
                    xml = xml + `</cac:Item>
                  <cac:Price>
                     <cbc:PriceAmount currencyID="${comprobante.moneda}">${valor.valor_unitario}</cbc:PriceAmount>
                  </cac:Price>
               </cac:DebitNoteLine>`;
        });
        xml = xml + `</DebitNote>`;

return xml;
}

async function xmlDoc_envio_resumen(emisor, signature, comprobante){
    if (!emisor.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        emisor.nombre_comercial = emisor.razon_social;
    }

    // if (!cliente.nombre_comercial) {
    //     // Si no tiene nombre comercial, se le pone la razon social
    //     cliente.nombre_comercial = cliente.razon_social;
    // }

    comprobante.total_texto = numeroALetras(comprobante.total_a_pagar);

    xml = `<?xml version="1.0" encoding="iso-8859-1" standalone="no"?>
    <SummaryDocuments xmlns="urn:sunat:names:specification:ubl:peru:schema:xsd:SummaryDocuments-1" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2" xmlns:sac="urn:sunat:names:specification:ubl:peru:schema:xsd:SunatAggregateComponents-1" xmlns:qdt="urn:oasis:names:specification:ubl:schema:xsd:QualifiedDatatypes-2" xmlns:udt="urn:un:unece:uncefact:data:specification:UnqualifiedDataTypesSchemaModule:2">
        <ext:UBLExtensions>
            <ext:UBLExtension>
                <ext:ExtensionContent/>
            </ext:UBLExtension>
        </ext:UBLExtensions>
        <cbc:UBLVersionID>2.0</cbc:UBLVersionID>
        <cbc:CustomizationID>1.1</cbc:CustomizationID>
        <cbc:ID>${comprobante.codigo_tipo_documento}-${comprobante.serie}-${comprobante.correlativo}</cbc:ID>
        <cbc:ReferenceDate>${comprobante.fecha_referencia}</cbc:ReferenceDate>
        <cbc:IssueDate>${comprobante.fecha_emision}</cbc:IssueDate>
        <cac:Signature>
            <cbc:ID>${comprobante.codigo_tipo_documento}-${comprobante.serie}-${comprobante.correlativo}</cbc:ID>
            <cac:SignatoryParty>
                <cac:PartyIdentification>
                    <cbc:ID>${signature.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${signature.razon_social}]]></cbc:Name>
                </cac:PartyName>
            </cac:SignatoryParty>
            <cac:DigitalSignatureAttachment>
                <cac:ExternalReference>
                    <cbc:URI>#SignatureSP</cbc:URI>
                </cac:ExternalReference>
            </cac:DigitalSignatureAttachment>
        </cac:Signature>
        <cac:AccountingSupplierParty>
            <cbc:CustomerAssignedAccountID>${emisor.numero_documento}</cbc:CustomerAssignedAccountID>
            <cbc:AdditionalAccountID>6</cbc:AdditionalAccountID>
            <cac:Party>
                <cac:PartyIdentification>
                    <cbc:ID schemeID="${emisor.codigo_tipo_documento_identidad}" schemeName="Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${emisor.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${emisor.nombre_comercial}]]></cbc:Name>
                </cac:PartyName>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${emisor.razon_social}]]></cbc:RegistrationName>
                    <cac:RegistrationAddress>
                        <cbc:ID schemeName="Ubigeos" schemeAgencyName="PE:INEI">${emisor.ubigeo}</cbc:ID>
                        <cbc:AddressTypeCode>${numero_de_anexo_del_establecimiento}</cbc:AddressTypeCode>
                        <cbc:CityName><![CDATA[${emisor.provincia}]]></cbc:CityName>
                        <cbc:CountrySubentity><![CDATA[${emisor.departamento}]]></cbc:CountrySubentity>
                        <cbc:District><![CDATA[${emisor.distrito}]]></cbc:District>
                        <cac:AddressLine>
                            <cbc:Line><![CDATA[${emisor.direccion}]]></cbc:Line>
                        </cac:AddressLine>
                        <cac:Country>
                            <cbc:IdentificationCode listID="ISO 3166-1" listAgencyName="United Nations Economic Commission for Europe" listName="Country">${emisor.pais}</cbc:IdentificationCode>
                        </cac:Country>
                    </cac:RegistrationAddress>
                </cac:PartyLegalEntity>
            </cac:Party>
        </cac:AccountingSupplierParty>`;
        
        comprobante['detalle'].forEach(function (valor, indice, array){
            // let code = 'cod_'+ valor.codigo_tipo_tributo;
            // let nombre_afectacion = cat5_codigos_de_tipos_de_tributos[code].nombre_tributo;
            // let tipo_afectacion = cat5_codigos_de_tipos_de_tributos[code].name_code;
            // let category_code = cat5_codigos_de_tipos_de_tributos[code].category_code;

            // <cbc:LineID>${valor.item}</cbc:LineID>
            xml = xml + `<sac:SummaryDocumentsLine>
                <cbc:LineID>${indice + 1}</cbc:LineID>
                <cbc:DocumentTypeCode>${valor.codigo_tipo_documento}</cbc:DocumentTypeCode> 
                <cbc:ID>${valor.identificador}</cbc:ID>`; 
                if(valor.cliente_tipo_documento && valor.cliente_numero_documento){
                    xml = xml + `<cac:AccountingCustomerParty>
                        <cbc:CustomerAssignedAccountID>${valor.cliente_numero_documento}</cbc:CustomerAssignedAccountID>
                        <cbc:AdditionalAccountID>${valor.cliente_tipo_documento}</cbc:AdditionalAccountID>
                    </cac:AccountingCustomerParty>`;
                }

                if(valor.codigo_tipo_documento == '07' || valor.codigo_tipo_documento == '08'){
                    // para notas de credito y debito
                    xml = xml + `<cac:BillingReference>
                        <cac:InvoiceDocumentReference>
                            <cbc:ID>${valor.referencia_identificador}</cbc:ID>
                            <cbc:DocumentTypeCode>${valor.referencia_tipo_documento}</cbc:DocumentTypeCode>
                        </cac:InvoiceDocumentReference>
                    </cac:BillingReference>`;
                }

                xml = xml + `<cac:Status>
                    <cbc:ConditionCode>${valor.status}</cbc:ConditionCode>
                </cac:Status>                
                <sac:TotalAmount currencyID="${comprobante.moneda}">${valor.valor_total}</sac:TotalAmount>
                <sac:BillingPayment>
                    <cbc:PaidAmount currencyID="${comprobante.moneda}">${valor.total_antes_de_impuestos}</cbc:PaidAmount>
                    <cbc:InstructionID>01</cbc:InstructionID>
                </sac:BillingPayment>
                <cac:TaxTotal>
                    <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.total_de_impuestos}</cbc:TaxAmount>
                    <cac:TaxSubtotal>
                        <cbc:TaxAmount currencyID="${comprobante.moneda}">${valor.igv}</cbc:TaxAmount>
                        <cac:TaxCategory>
                           <cac:TaxScheme>
                              <cbc:ID>1000</cbc:ID>
                              <cbc:Name>IGV</cbc:Name>
                              <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                           </cac:TaxScheme>
                        </cac:TaxCategory>
                    </cac:TaxSubtotal>
                </cac:TaxTotal>
            </sac:SummaryDocumentsLine>`;
        })

        xml = xml + `</SummaryDocuments>`;

    return xml;
}

async function xmlDoc_envio_resumen_anulaciones(emisor, signature, comprobante){
    if (!emisor.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        emisor.nombre_comercial = emisor.razon_social;
    }

    // if (!cliente.nombre_comercial) {
    //     // Si no tiene nombre comercial, se le pone la razon social
    //     cliente.nombre_comercial = cliente.razon_social;
    // }

    comprobante.total_texto = numeroALetras(comprobante.total_a_pagar);

    xml = `<?xml version="1.0" encoding="iso-8859-1" standalone="no"?>
    <VoidedDocuments xmlns="urn:sunat:names:specification:ubl:peru:schema:xsd:VoidedDocuments-1" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2" xmlns:sac="urn:sunat:names:specification:ubl:peru:schema:xsd:SunatAggregateComponents-1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
        <ext:UBLExtensions>
            <ext:UBLExtension>
                <ext:ExtensionContent/>
            </ext:UBLExtension>
        </ext:UBLExtensions>
        <cbc:UBLVersionID>2.0</cbc:UBLVersionID>
        <cbc:CustomizationID>1.0</cbc:CustomizationID>
        <cbc:ID>${comprobante.codigo_tipo_documento}-${comprobante.serie}-${comprobante.correlativo}</cbc:ID>
        <cbc:ReferenceDate>${comprobante.fecha_referencia}</cbc:ReferenceDate>
        <cbc:IssueDate>${comprobante.fecha_emision}</cbc:IssueDate>
        <cac:Signature>
            <cbc:ID>${comprobante.codigo_tipo_documento}-${comprobante.serie}-${comprobante.correlativo}</cbc:ID>
            <cac:SignatoryParty>
                <cac:PartyIdentification>
                    <cbc:ID>${signature.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${signature.razon_social}]]></cbc:Name>
                </cac:PartyName>
            </cac:SignatoryParty>
            <cac:DigitalSignatureAttachment>
                <cac:ExternalReference>
                    <cbc:URI>#SignatureSP</cbc:URI>
                </cac:ExternalReference>
            </cac:DigitalSignatureAttachment>
        </cac:Signature>
        <cac:AccountingSupplierParty>
            <cbc:CustomerAssignedAccountID>${emisor.numero_documento}</cbc:CustomerAssignedAccountID>
            <cbc:AdditionalAccountID>6</cbc:AdditionalAccountID>
            <cac:Party>
                <cac:PartyIdentification>
                    <cbc:ID schemeID="${emisor.codigo_tipo_documento_identidad}" schemeName="Documento de Identidad" schemeAgencyName="PE:SUNAT" schemeURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo06">${emisor.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${emisor.nombre_comercial}]]></cbc:Name>
                </cac:PartyName>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${emisor.razon_social}]]></cbc:RegistrationName>
                    <cac:RegistrationAddress>
                        <cbc:ID schemeName="Ubigeos" schemeAgencyName="PE:INEI">${emisor.ubigeo}</cbc:ID>
                        <cbc:AddressTypeCode>${numero_de_anexo_del_establecimiento}</cbc:AddressTypeCode>
                        <cbc:CityName><![CDATA[${emisor.provincia}]]></cbc:CityName>
                        <cbc:CountrySubentity><![CDATA[${emisor.departamento}]]></cbc:CountrySubentity>
                        <cbc:District><![CDATA[${emisor.distrito}]]></cbc:District>
                        <cac:AddressLine>
                            <cbc:Line><![CDATA[${emisor.direccion}]]></cbc:Line>
                        </cac:AddressLine>
                        <cac:Country>
                            <cbc:IdentificationCode listID="ISO 3166-1" listAgencyName="United Nations Economic Commission for Europe" listName="Country">${emisor.pais}</cbc:IdentificationCode>
                        </cac:Country>
                    </cac:RegistrationAddress>
                </cac:PartyLegalEntity>
            </cac:Party>
        </cac:AccountingSupplierParty>`;
        
        comprobante['detalle'].forEach(function (valor, indice, array){

            xml = xml + `<sac:VoidedDocumentsLine>
                <cbc:LineID>${indice + 1}</cbc:LineID>
                <cbc:DocumentTypeCode>${valor.codigo_tipo_documento}</cbc:DocumentTypeCode>
                <sac:DocumentSerialID>${valor.serie}</sac:DocumentSerialID>
                <sac:DocumentNumberID>${valor.correlativo}</sac:DocumentNumberID>
                <sac:VoidReasonDescription><![CDATA[${valor.descripcion}]]></sac:VoidReasonDescription>
            </sac:VoidedDocumentsLine>`;
        })

        xml = xml + `</VoidedDocuments>`;

    return xml;
}

async function xmlDoc_guia_remision(emisor, signature, cliente, comprobante){
    if (!emisor.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        emisor.nombre_comercial = emisor.razon_social;
    }

    if (!cliente.nombre_comercial) {
        // Si no tiene nombre comercial, se le pone la razon social
        cliente.nombre_comercial = cliente.razon_social;
    }

    comprobante.total_texto = numeroALetras(comprobante.total_a_pagar);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
    <DespatchAdvice xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:qdt="urn:oasis:names:specification:ubl:schema:xsd:QualifiedDatatypes-2" xmlns:ccts="urn:un:unece:uncefact:documentation:2" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:udt="urn:un:unece:uncefact:data:specification:UnqualifiedDataTypesSchemaModule:2" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:sac="urn:sunat:names:specification:ubl:peru:schema:xsd:SunatAggregateComponents-1" xmlns="urn:oasis:names:specification:ubl:schema:xsd:DespatchAdvice-2">
        <ext:UBLExtensions>
            <ext:UBLExtension>
                <ext:ExtensionContent />
            </ext:UBLExtension>
        </ext:UBLExtensions>
        <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
        <cbc:CustomizationID>1.0</cbc:CustomizationID>
        <cbc:ID>${comprobante.serie}-${comprobante.correlativo}</cbc:ID>
        <cbc:IssueDate>${comprobante.fecha_emision}</cbc:IssueDate>
        <cbc:IssueTime>${comprobante.hora_emision}</cbc:IssueTime>
        <cbc:DespatchAdviceTypeCode>${comprobante.codigo_tipo_documento}</cbc:DespatchAdviceTypeCode>	
        <cbc:Note languageLocaleID="1000"><![CDATA[]]></cbc:Note>
        <cac:Signature>
            <cbc:ID>${signature.numero_documento}</cbc:ID>
            <cbc:Note><![CDATA[${signature.nombre_comercial}]]></cbc:Note>
            <cac:SignatoryParty>
                <cac:PartyIdentification>
                    <cbc:ID>${signature.numero_documento}</cbc:ID>
                </cac:PartyIdentification>
                <cac:PartyName>
                    <cbc:Name><![CDATA[${signature.razon_social}]]></cbc:Name>
                </cac:PartyName>
            </cac:SignatoryParty>
            <cac:DigitalSignatureAttachment>
                <cac:ExternalReference>
                    <cbc:URI>#SignatureSP</cbc:URI>
                </cac:ExternalReference>
            </cac:DigitalSignatureAttachment>
        </cac:Signature>
        <cac:DespatchSupplierParty>
            <cbc:CustomerAssignedAccountID schemeID="6">${emisor.numero_documento}</cbc:CustomerAssignedAccountID>
            <cac:Party>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${emisor.razon_social}]]></cbc:RegistrationName>
                </cac:PartyLegalEntity>
            </cac:Party>
        </cac:DespatchSupplierParty>    
        <cac:DeliveryCustomerParty>
            <cbc:CustomerAssignedAccountID schemeID="6">${cliente.numero_documento}</cbc:CustomerAssignedAccountID>
            <cac:Party>
                <cac:PartyLegalEntity>
                    <cbc:RegistrationName><![CDATA[${cliente.razon_social}]]></cbc:RegistrationName>
                </cac:PartyLegalEntity>
            </cac:Party>
        </cac:DeliveryCustomerParty>
        <cac:Shipment>
            <cbc:ID>1</cbc:ID>
            <cbc:HandlingCode>${comprobante.motivo_traslado}</cbc:HandlingCode>
            <cbc:Information>VENTA</cbc:Information>
            <cbc:GrossWeightMeasure unitCode="KGM">${comprobante.peso}</cbc:GrossWeightMeasure>
            <cac:ShipmentStage>
                <cbc:TransportModeCode>${comprobante.modalidad_traslado}</cbc:TransportModeCode>
                <cac:TransitPeriod>
                    <cbc:StartDate>2021-09-01</cbc:StartDate>
                </cac:TransitPeriod>`;

                if(comprobante.modalidad_traslado == '01'){
                    // se especifica numero de documento del transportista, tipo de documento
                    xml = xml + `<cac:CarrierParty>
                        <cac:PartyIdentification>
                            <cbc:ID schemeID="${comprobante.tipo_documento_transportista}">${comprobante.documento_transportista}</cbc:ID>
                        </cac:PartyIdentification>
                        <cac:PartyName>
                            <cbc:Name><![CDATA[${comprobante.datos_transportista}]]></cbc:Name>
                        </cac:PartyName>
                    </cac:CarrierParty>`;
                }

                if(comprobante.modalidad_traslado == '02'){
                    // se especifica los datos del vehiculo y los datos del conductor
                    xml = xml + `<cac:TransportMeans>
                        <cac:RoadTransport>
                           <cbc:LicensePlateID>${comprobante.placa_vehiculo}</cbc:LicensePlateID>
                        </cac:RoadTransport>
                    </cac:TransportMeans>
                     <cac:DriverPerson>
                        <cbc:ID schemeID="${comprobante.tipo_documento_conductor}">${comprobante.numero_documento_conductor}</cbc:ID>
                     </cac:DriverPerson>`		        
                }

            xml = xml + `</cac:ShipmentStage>            
            <cac:Delivery>
                <cac:DeliveryAddress>
                    <cbc:ID>${comprobante.destino.ubigeo}</cbc:ID>
                    <cbc:StreetName><![CDATA[${comprobante.destino.direccion}]]></cbc:StreetName>
                </cac:DeliveryAddress>
            </cac:Delivery>
            
            <cac:OriginAddress>
                <cbc:ID>${comprobante.origen.ubigeo}</cbc:ID>
                <cbc:StreetName><![CDATA[${comprobante.origen.direccion}]]></cbc:StreetName>
            </cac:OriginAddress>
        </cac:Shipment>`;
        
        

    comprobante['detalle'].forEach(function (valor, indice, array) {
    
        xml = xml + `<cac:DespatchLine>
              <cbc:ID>${valor.item}</cbc:ID>
              <cbc:DeliveredQuantity unitCode="${valor.unidad}" unitCodeListID="UN/ECE rec 20" unitCodeListAgencyName="United Nations Economic Commission for Europe">${valor.cantidad}</cbc:DeliveredQuantity>
              <cac:OrderLineReference>
                <cbc:LineID>${valor.item}</cbc:LineID>
              </cac:OrderLineReference>`;
              

            xml = xml + `<cac:Item>
                 <cbc:Name><![CDATA[${valor.descripcion}]]></cbc:Name>
                 <cac:SellersItemIdentification>
                    <cbc:ID><![CDATA[${valor.codigo_producto_en_sistema}]]></cbc:ID>
                 </cac:SellersItemIdentification>
              </cac:Item>
           </cac:DespatchLine>`;
    });

    xml = xml + `</DespatchAdvice>`;

    return xml;
}


async function xmlEnvelopeResumenes(nombreXML, emisor) {

    let contenidoDelZip = fs.readFileSync(path.join(__dirname, '..', 'data', 'b_xml_firmados', nombreXML + '.zip'), { encoding: 'base64' });

    let envelope = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://service.sunat.gob.pe" xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
        <soapenv:Header>
            <wsse:Security>
                <wsse:UsernameToken>
                    <wsse:Username>${emisor.numero_documento}${emisor.usuario_sol}</wsse:Username>
                    <wsse:Password>${emisor.clave_sol}</wsse:Password>
                </wsse:UsernameToken>
            </wsse:Security>
        </soapenv:Header>
        <soapenv:Body>
            <ser:sendSummary>
                <fileName>${nombreXML}.zip</fileName>
                <contentFile>${contenidoDelZip}</contentFile>
            </ser:sendSummary>
        </soapenv:Body>
    </soapenv:Envelope>`;


    return envelope;
}

async function xmlEnvelopeTickets(ticket, emisor) {

    let envelope = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://service.sunat.gob.pe" xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
        <soapenv:Header>
            <wsse:Security>
                <wsse:UsernameToken>
                    <wsse:Username>${emisor.numero_documento}${emisor.usuario_sol}</wsse:Username>
                    <wsse:Password>${emisor.clave_sol}</wsse:Password>
                </wsse:UsernameToken>
            </wsse:Security>
        </soapenv:Header>
        <soapenv:Body>
            <ser:getStatus>
                <ticket>${ticket}</ticket>
            </ser:getStatus>
        </soapenv:Body>
    </soapenv:Envelope>`;


    return envelope;
}


async function xmlEnvelope(nombreXML, contenidoDelZip, emisor) {

    let envelope = `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" 
    xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://service.sunat.gob.pe" 
    xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
        <soapenv:Header>
            <wsse:Security>
                <wsse:UsernameToken>
                    <wsse:Username>${emisor.numero_documento}${emisor.usuario_sol}</wsse:Username>
                    <wsse:Password>${emisor.clave_sol}</wsse:Password>
                </wsse:UsernameToken>
            </wsse:Security>
        </soapenv:Header>
        <soapenv:Body>
            <ser:sendBill>
                <fileName>${nombreXML}.zip</fileName>
                <contentFile>${contenidoDelZip}</contentFile>
            </ser:sendBill>
        </soapenv:Body>
    </soapenv:Envelope>`;

    return envelope;
}


async function envelopeConsultas(emisor, comprobante){
    let envelope =  `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" 
    xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://service.sunat.gob.pe" 
    xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
        <soapenv:Header>
            <wsse:Security>
                <wsse:UsernameToken>
                    <wsse:Username>${emisor.numero_documento}${emisor.usuario_sol}</wsse:Username>
                    <wsse:Password>${emisor.clave_sol}</wsse:Password>
                </wsse:UsernameToken>
            </wsse:Security>
        </soapenv:Header>
        <soapenv:Body>
            <ser:getStatus>
                <rucComprobante>${emisor.numero_documento}</rucComprobante>
                <tipoComprobante>${comprobante.codigo_tipo_documento}</tipoComprobante>
                <serieComprobante>${comprobante.serie}</serieComprobante>
                <numeroComprobante>${comprobante.correlativo}</numeroComprobante>
            </ser:getStatus>
        </soapenv:Body>
    </soapenv:Envelope>`;

    return envelope;
}

module.exports.xmlDoc      = xmlDoc;
module.exports.xmlDoc_nota_credito = xmlDoc_nota_credito;
module.exports.xmlDoc_nota_debito = xmlDoc_nota_debito;
module.exports.xmlDoc_envio_resumen = xmlDoc_envio_resumen;
module.exports.xmlEnvelopeResumenes = xmlEnvelopeResumenes;
module.exports.xmlEnvelopeTickets = xmlEnvelopeTickets;
module.exports.xmlDoc_envio_resumen_anulaciones = xmlDoc_envio_resumen_anulaciones;
module.exports.xmlDoc_guia_remision = xmlDoc_guia_remision;
module.exports.xmlEnvelope = xmlEnvelope;
module.exports.envelopeConsultas = envelopeConsultas;