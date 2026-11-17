import unittest
from openai_piece_corpus import parse_page
class PieceTests(unittest.TestCase):
 def test_next_piece_is_a_boundary(self):
  rows=parse_page('VÁSTAGO N° PARTE:\nCOMENTARIOS:\n• Rayaduras.\nRECOMENDACIONES:\n• Fabricar vástago.\nTAPA PRINCIPAL N° PARTE:\nCOMENTARIOS:\n• Corrosión.\nRECOMENDACIONES:\n• Pulido general.\nventas@empresa.pe')
  self.assertEqual([r['scopeKey'] for r in rows],['vastago','tapa:principal'])
  self.assertEqual(rows[0]['recommendations'],['Fabricar vástago.'])
  self.assertNotIn('ventas',str(rows));self.assertNotIn('Pulido',str(rows[0]))
 def test_intermediate_stages_remain_distinct(self):
  rows=parse_page('CUERPO INTERMEDIO 1 N° PARTE:\nCOMENTARIOS:\n• Rayas.\nRECOMENDACIONES:\n• Dar bruñido regular.\nCUERPO INTERMEDIO 3 N° PARTE:\nCOMENTARIOS:\n• Leves rayas.\nRECOMENDACIONES:\n• Dar bruñido mínimo.')
  self.assertEqual([r['scopeKey'] for r in rows],['intermedio:1','intermedio:3'])
 def test_no_heading_or_missing_section_is_not_attributed(self):
  self.assertEqual(parse_page('RECOMENDACIONES:\n• Bruñido mínimo.'),[])
  self.assertEqual(parse_page('CAMISA\n6. CONTROL DIMENSIONAL\nLong. de bruñido: D270'),[])
 def test_unknown_piece_header_cannot_leak_into_previous_piece(self):
  rows=parse_page('PISTON:\nCOMENTARIOS:\n• Rayas.\nRECOMENDACIONES:\n• Fabricar pistón.\nELEMENTOS SELLANTES:\nCOMENTARIOS:\n• Desgaste.\nRECOMENDACIONES:\n• Cambiar sellos.')
  self.assertEqual(rows[0]['recommendations'],['Fabricar pistón.'])
  self.assertNotIn('Cambiar',str(rows[0]))
if __name__=='__main__':unittest.main()
