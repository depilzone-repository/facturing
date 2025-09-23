/**
 * Master-Coders
 * soportemastercoders@gmail.com
 * https://master-coders.com/
*/

'use strict';
var a0_0xfd4a37 = a0_0xe9e5;
(function (_0x293438, _0x195a67) {
    var _0x54d606 = a0_0xe9e5, _0xab20e7 = _0x293438();
    while (!![]) {
        try {
            var _0x9d73c6 = -parseInt(_0x54d606(0x107)) / 0x1 * (-parseInt(_0x54d606(0xf5)) / 0x2) + -parseInt(_0x54d606(0xf2)) / 0x3 + -parseInt(_0x54d606(0x104)) / 0x4 + -parseInt(_0x54d606(0x105)) / 0x5 + parseInt(_0x54d606(0xf4)) / 0x6 + parseInt(_0x54d606(0xea)) / 0x7 + parseInt(_0x54d606(0xfa)) / 0x8 * (parseInt(_0x54d606(0xe9)) / 0x9);
            if (_0x9d73c6 === _0x195a67)
                break;
            else
                _0xab20e7['push'](_0xab20e7['shift']());
        } catch (_0x5d5b93) {
            _0xab20e7['push'](_0xab20e7['shift']());
        }
    }
}(a0_0x55a9, 0xc32a8));
var forge = require('node-forge'), pki = forge[a0_0xfd4a37(0xf9)];
function a0_0xe9e5(_0x3f36ff, _0x11ccba) {
    var _0x55a9c7 = a0_0x55a9();
    return a0_0xe9e5 = function (_0xe9e5aa, _0x5a99f0) {
        _0xe9e5aa = _0xe9e5aa - 0xe9;
        var _0x52cb00 = _0x55a9c7[_0xe9e5aa];
        return _0x52cb00;
    }, a0_0xe9e5(_0x3f36ff, _0x11ccba);
}
function SignData(_0x55acee) {
    var _0x162dd6 = a0_0xfd4a37, _0x3e82d9 = _0x55acee;
    if (!this instanceof SignData)
        return new SignData();
    Buffer[_0x162dd6(0x102)](_0x3e82d9) && (_0x3e82d9 = _0x3e82d9['toString'](_0x162dd6(0xf8)));
    if (_0x3e82d9 == null || typeof _0x3e82d9 !== _0x162dd6(0xec))
        throw new Error(_0x162dd6(0xfb));
    this['_certificatePEM'] = _0x3e82d9, this['getKeyInfo'] = function (_0x4bc285, _0x5e31a5) {
        var _0x1ebd37 = _0x162dd6, _0x3598eb, _0x14ae7c, _0x52a825, _0x2eadc9;
        return _0x2eadc9 = _0x5e31a5 || '', _0x2eadc9 = _0x2eadc9 ? _0x2eadc9 + ':' : _0x2eadc9, _0x52a825 = forge[_0x1ebd37(0xfd)][_0x1ebd37(0xf1)](forge[_0x1ebd37(0x101)][_0x1ebd37(0xf0)](this[_0x1ebd37(0x100)])[0x0][_0x1ebd37(0xf7)]), _0x14ae7c = pki[_0x1ebd37(0xeb)](this[_0x1ebd37(0x100)]), _0x3598eb = '<' + _0x2eadc9 + _0x1ebd37(0x106), _0x3598eb += '<' + _0x2eadc9 + _0x1ebd37(0x103), _0x3598eb += getSubjectName(_0x14ae7c), _0x3598eb += '</' + _0x2eadc9 + _0x1ebd37(0x103), _0x3598eb += '<' + _0x2eadc9 + _0x1ebd37(0xfc), _0x3598eb += _0x52a825, _0x3598eb += '</' + _0x2eadc9 + _0x1ebd37(0xfc), _0x3598eb += '</' + _0x2eadc9 + 'X509Data>', _0x3598eb;
    }, this[_0x162dd6(0xee)] = function () {
        var _0x5661a8 = _0x162dd6;
        return this[_0x5661a8(0x100)];
    };
}
function a0_0x55a9() {
    var _0x1b21ea = [
        'pem',
        'isBuffer',
        'X509SubjectName>',
        '1575340yxAIlW',
        '7566165nVnJAY',
        'X509Data>',
        '7PJnMaP',
        'exports',
        '27702783EhYPep',
        '5449633jEjNMx',
        'certificateFromPem',
        'string',
        'reduce',
        'getKey',
        'value',
        'decode',
        'encode64',
        '4734447fyLalr',
        'getField',
        '1651920FXUudK',
        '43626ciiyDQ',
        'join',
        'body',
        'ascii',
        'pki',
        '8SFHHML',
        'certificatePEM\x20must\x20be\x20a\x20valid\x20certificate\x20in\x20PEM\x20format',
        'X509Certificate>',
        'util',
        'isArray',
        'subject',
        '_certificatePEM'
    ];
    a0_0x55a9 = function () {
        return _0x1b21ea;
    };
    return a0_0x55a9();
}
function getSubjectName(_0x4761b9) {
    var _0x479aba = a0_0xfd4a37, _0x535f4a, _0x115675 = [
            'CN',
            'OU',
            'O',
            'L',
            'ST',
            'C'
        ];
    return _0x4761b9[_0x479aba(0xff)] && (_0x535f4a = _0x115675[_0x479aba(0xed)](function (_0x167e1b, _0x4c566c) {
        var _0x115a41 = _0x479aba, _0x2f1192 = _0x4761b9['subject'][_0x115a41(0xf3)](_0x4c566c);
        return _0x2f1192 && _0x167e1b['push'](_0x4c566c + '=' + _0x2f1192[_0x115a41(0xef)]), _0x167e1b;
    }, [])), Array[_0x479aba(0xfe)](_0x535f4a) ? _0x535f4a[_0x479aba(0xf6)](',') : '';
}
module[a0_0xfd4a37(0x108)] = SignData;