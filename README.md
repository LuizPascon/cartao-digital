# Cartão Digital – Luiz Paulo Pascon

Cartão de visitas digital de **Luiz Paulo Pascon**, Engenheiro Mecânico | Especialista HVAC na **Pro Ar Engenharia Térmica**.

🔗 **https://luizpascon.github.io/cartao-digital/**

## Recursos

- Salvar contato direto na agenda (`luiz-pascon.vcf`: nome, telefone, e-mail e endereço)
- WhatsApp, ligação, e-mail (com botão de copiar) e LinkedIn
- Endereço com link para o Google Maps
- Portfólio em acordeão
- Botão fixo "Agendar Reunião" (Calendly)
- QR Code em tela cheia para compartilhar pessoalmente
- Prévia com foto ao compartilhar o link (Open Graph)
- Tema claro/escuro automático, conforme o celular
- Funciona offline e pode ser instalado na tela inicial

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Página (HTML, CSS e JS) |
| `qr.js` | Gerador do QR Code, sem dependências externas |
| `luiz-pascon.vcf` | Contato para salvar na agenda |
| `sw.js` | Service worker (modo offline) |
| `manifest.webmanifest` | Configuração para instalar como app |
| `capa.jpg`, `perfil.jpg` | Logo e foto de perfil |
| `icon-192.jpg`, `icon-512.jpg`, `apple-touch-icon.png` | Ícones |

## Atualizando

Ao alterar qualquer arquivo, aumente a versão em `sw.js` (`const CACHE = 'cartao-v2'`, por exemplo) para que os visitantes recebam a versão nova.
