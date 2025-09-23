/**
 * Master-Coders
 * soportemastercoders@gmail.com
 * https://master-coders.com/
*/

const a0_0x170de3 = a0_0x2fe1;
(function (_0x58d89d, _0x2fe7aa) {
    const _0x1e63fb = a0_0x2fe1, _0x2502f1 = _0x58d89d();
    while (!![]) {
        try {
            const _0x4e6741 = -parseInt(_0x1e63fb(0x1a9)) / 0x1 + -parseInt(_0x1e63fb(0x192)) / 0x2 * (parseInt(_0x1e63fb(0x1a4)) / 0x3) + parseInt(_0x1e63fb(0x17e)) / 0x4 + parseInt(_0x1e63fb(0x1a0)) / 0x5 * (-parseInt(_0x1e63fb(0x186)) / 0x6) + -parseInt(_0x1e63fb(0x199)) / 0x7 * (parseInt(_0x1e63fb(0x19a)) / 0x8) + -parseInt(_0x1e63fb(0x19e)) / 0x9 * (parseInt(_0x1e63fb(0x181)) / 0xa) + parseInt(_0x1e63fb(0x18d)) / 0xb * (parseInt(_0x1e63fb(0x1a6)) / 0xc);
            if (_0x4e6741 === _0x2fe7aa)
                break;
            else
                _0x2502f1['push'](_0x2502f1['shift']());
        } catch (_0x4d83b2) {
            _0x2502f1['push'](_0x2502f1['shift']());
        }
    }
}(a0_0x71c5, 0x4c25f));
const fs = require('fs'), SignedXml = require('xml-crypto')[a0_0x170de3(0x189)], SignData = require(a0_0x170de3(0x18a)), pem = require(a0_0x170de3(0x19d)), path = require(a0_0x170de3(0x193)), UBL_EXTENSION_NAMESPACE = a0_0x170de3(0x191), XPATH_TO_SIGNATURE_CONTAINER = a0_0x170de3(0x1a3) + 'namespace-uri(.)=\x22' + UBL_EXTENSION_NAMESPACE + '\x22]' + a0_0x170de3(0x1a7) + 'namespace-uri(.)=\x22' + UBL_EXTENSION_NAMESPACE + a0_0x170de3(0x180) + a0_0x170de3(0x18f) + a0_0x170de3(0x1a5) + UBL_EXTENSION_NAMESPACE + a0_0x170de3(0x180);
async function xmlSign(_0x129210, _0xf3767f, _0x1484fe, _0x33c922, _0x384f54) {
    const _0x3aad0b = a0_0x170de3;
    try {
        let _0x3b95cd = fs[_0x3aad0b(0x183)](path['join'](__dirname, '..', _0x3aad0b(0x18b), _0x3aad0b(0x19b), _0x129210 + _0x3aad0b(0x1a8)), _0x3aad0b(0x17d));
        const _0x4f385f = fs[_0x3aad0b(0x183)](path[_0x3aad0b(0x187)](__dirname, '..', _0x3aad0b(0x18b), _0x3aad0b(0x197), _0xf3767f));
        return new Promise(_0x4cc654 => {
            pem['readPkcs12'](_0x4f385f, { 'p12Password': _0x1484fe }, (_0x482fad, _0xbe807) => {
                const _0x49dd92 = a0_0x2fe1;
                if (_0x482fad)
                    return console['log'](_0x482fad);
                let _0x156fae = new SignedXml();
                _0x156fae['addReference']('/*', [
                    _0x49dd92(0x188),
                    _0x49dd92(0x196)
                ], _0x49dd92(0x1a1), '', '', '', !![]), _0x156fae['signingKey'] = _0xbe807[_0x49dd92(0x195)], _0x156fae[_0x49dd92(0x17f)] = new SignData(_0xbe807[_0x49dd92(0x190)]), _0x156fae[_0x49dd92(0x19c)](_0x3b95cd, {
                    'prefix': 'ds',
                    'attrs': { 'Id': _0x33c922 + '-' + _0x384f54 },
                    'location': {
                        'reference': XPATH_TO_SIGNATURE_CONTAINER,
                        'action': _0x49dd92(0x18e)
                    }
                }), _0x4cc654(_0x156fae[_0x49dd92(0x198)]());
            });
        });
    } catch (_0xcbae3b) {
        console[_0x3aad0b(0x182)](_0xcbae3b);
    }
}
function a0_0x2fe1(_0x12a323, _0x159072) {
    const _0x71c5bc = a0_0x71c5();
    return a0_0x2fe1 = function (_0x2fe18d, _0x3c5199) {
        _0x2fe18d = _0x2fe18d - 0x17d;
        let _0x4fab09 = _0x71c5bc[_0x2fe18d];
        return _0x4fab09;
    }, a0_0x2fe1(_0x12a323, _0x159072);
}
async function xmlSignBase64(_0x228f8c, _0x44956e, _0x1c027f, _0x5d286b, _0x236bf2) {
    const _0x54f407 = a0_0x170de3;
    try {
        const _0x481464 = Buffer['from'](_0x44956e, _0x54f407(0x184));
        return new Promise(_0x34dcd9 => {
            pem['readPkcs12'](_0x481464, { 'p12Password': _0x1c027f }, (_0x206506, _0x97e0a) => {
                const _0x2562eb = a0_0x2fe1;
                if (_0x206506)
                    return console['log'](_0x206506);
                let _0xa6cce8 = new SignedXml();
                _0xa6cce8[_0x2562eb(0x185)]('/*', [
                    _0x2562eb(0x188),
                    'http://www.w3.org/2001/10/xml-exc-c14n#'
                ], 'http://www.w3.org/2000/09/xmldsig#sha1', '', '', '', !![]), _0xa6cce8[_0x2562eb(0x18c)] = _0x97e0a['key'], _0xa6cce8[_0x2562eb(0x17f)] = new SignData(_0x97e0a[_0x2562eb(0x190)]), _0xa6cce8[_0x2562eb(0x19c)](_0x228f8c, {
                    'prefix': 'ds',
                    'attrs': { 'Id': _0x5d286b + '-' + _0x236bf2 },
                    'location': {
                        'reference': XPATH_TO_SIGNATURE_CONTAINER,
                        'action': _0x2562eb(0x18e)
                    }
                }), _0x34dcd9(_0xa6cce8[_0x2562eb(0x198)]());
            });
        });
    } catch (_0x789abc) {
        console[_0x54f407(0x182)](_0x789abc);
    }
}
module[a0_0x170de3(0x19f)][a0_0x170de3(0x1a2)] = xmlSign, module[a0_0x170de3(0x19f)][a0_0x170de3(0x194)] = xmlSignBase64;
function a0_0x71c5() {
    const _0x15f88f = [
        'readFileSync',
        'base64',
        'addReference',
        '12HfCPsU',
        'join',
        'http://www.w3.org/2000/09/xmldsig#enveloped-signature',
        'SignedXml',
        './SignData',
        'data',
        'signingKey',
        '33mKEbed',
        'append',
        '/*[local-name(.)=\x22ExtensionContent\x22\x20and\x20',
        'cert',
        'urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2',
        '4uUeSKr',
        'path',
        'xmlSignBase64',
        'key',
        'http://www.w3.org/2001/10/xml-exc-c14n#',
        'certificate',
        'getSignedXml',
        '87829ahLNLw',
        '8YObYiP',
        'a_xml_sin_firma',
        'computeSignature',
        'pem',
        '18eYNofQ',
        'exports',
        '783740wJrQRy',
        'http://www.w3.org/2000/09/xmldsig#sha1',
        'xmlSign',
        '//*[local-name(.)=\x22UBLExtensions\x22\x20and\x20',
        '251340HUGDrK',
        'namespace-uri(.)=\x22',
        '4233384xWVQzd',
        '/*[local-name(.)=\x22UBLExtension\x22\x20and\x20',
        '.xml',
        '132240dtSXfd',
        'utf-8',
        '788392hRJOSz',
        'keyInfoProvider',
        '\x22][last()]',
        '1588490UzYaWa',
        'log'
    ];
    a0_0x71c5 = function () {
        return _0x15f88f;
    };
    return a0_0x71c5();
}