import test from 'node:test';
import assert from 'node:assert/strict';
import {clientAccessCode,privateDeliveryAccess} from '../shared/client-access.ts';
import {sceneTransitionPolicy} from '../shared/report-motion.ts';

test('clave separada, URL limpia y compatible con el contrato de sesión',()=>{
 const code='a'.repeat(43),value=privateDeliveryAccess('https://hpi.example/cliente/',code);
 assert.deepEqual(value,{url:'https://hpi.example/cliente/',code});
 assert.ok(!value.url.includes(code));
 assert.equal(clientAccessCode('  '+code+'  '),code);
 for(const invalid of ['', '123456', 'a'.repeat(44), 'https://hpi.example/#entrega='+code, 'a'.repeat(42)+'!'])assert.equal(clientAccessCode(invalid),null);
 assert.throws(()=>privateDeliveryAccess('https://hpi.example/cliente/', '1234'));
 assert.throws(()=>privateDeliveryAccess('https://hpi.example/cliente/#secret',code));
});
test('cámara anima cambios en ambos paneles y evita animación inicial o inaccesible',()=>{
 assert.deepEqual(sceneTransitionPolicy({first:false,reduced:false,active:true,hidden:false}),{animate:true,duration:260});
 for(const flag of ['first','reduced','hidden'])assert.equal(sceneTransitionPolicy({first:false,reduced:false,active:true,hidden:false,[flag]:true}).animate,false);
 assert.equal(sceneTransitionPolicy({first:false,reduced:false,active:false,hidden:false}).animate,false);
});
