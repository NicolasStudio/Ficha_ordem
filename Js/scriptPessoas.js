// Pessoas importantes: aba na lateral da ficha (abaixo de Rituais) que abre um painel com
// um cartão por pessoa: nome, até 3 corações (afeto) e até 3 caveiras (rivalidade).
// A relação é uma coisa ou outra: marcar um coração apaga as caveiras, e vice-versa.
// Tudo vai para o campo escondido "pessoasImportantes" (JSON) e é salvo junto com a
// ficha no botão Salvar.
import { somenteLeitura } from "./scriptFicha.js";

const MAX_PESSOAS = 20;
const MAX_MARCAS = 3;

// Desenhos: vazios ficam como uma sombra no formato; marcados ganham cor
const SVG = {
    coracao: '<path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.8 4.2 7.2C19.5 16.4 12 21 12 21z"/>',
    caveira: '<path fill-rule="evenodd" d="M12 2C6.9 2 3 5.7 3 10.4c0 2.9 1.4 5 3.5 6.2V20a1 1 0 0 0 1 1H9v-2h1.5v2h3v-2H15v2h1.5a1 1 0 0 0 1-1v-3.4c2.1-1.2 3.5-3.3 3.5-6.2C21 5.7 17.1 2 12 2zM8.5 9.3a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2zm7 0a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2zM12 13.6l1.3 2.4h-2.6z"/>'
};
// Imagens que substituem os desenhos (null = usa o desenho acima)
const IMAGENS = {
    coracao: 'Img/Coração Ritualístico em Tinta Vermelha-1.png',
    caveira: 'Img/Emblema de Crânio e Sigilo em Tinta-2.png'
};
const NOMES = { coracao: ['coração', 'corações'], caveira: ['caveira', 'caveiras'] };

const aba = document.querySelector('.abaPessoasImportantes');
const painel = document.getElementById('painelPessoasImportantes');
const lista = painel.querySelector('.listaPessoasImportantes');
const botaoNova = painel.querySelector('.novaPessoaImportante');
const campoSalvo = document.getElementById('pessoasImportantes');

// ================= Abrir e fechar (como os painéis de Perícias e Rituais) =================
const fundo = document.createElement('div');
fundo.className = 'fundoPericias'; // mesmo fundo escuro do painel de Perícias
document.body.appendChild(fundo);

function abrir() {
    painel.hidden = false;
    aba.hidden = true;
    aba.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
        painel.classList.add('aberto');
        fundo.classList.add('aberto');
    });
}

function fechar() {
    painel.classList.remove('aberto');
    fundo.classList.remove('aberto');
    aba.setAttribute('aria-expanded', 'false');
    setTimeout(() => {
        painel.hidden = true;
        aba.hidden = false;
    }, 400); // espera a animação de saída
}

aba.addEventListener('click', abrir);
fundo.addEventListener('click', () => {
    if (painel.classList.contains('aberto')) fechar();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && painel.classList.contains('aberto')) fechar();
});

// ================= Cartões =================
const limitar = valor => Math.max(0, Math.min(MAX_MARCAS, parseInt(valor, 10) || 0));

function lerSalvos() {
    try {
        const pessoas = JSON.parse(campoSalvo.value || '[]');
        return Array.isArray(pessoas) ? pessoas : [];
    } catch {
        return [];
    }
}

// O campo salvo recebe todos os cartões (os totalmente vazios ficam de fora)
function guardar() {
    const pessoas = [...lista.children].map(cartao => ({
        nome: cartao.querySelector('.nomePessoa').value.trim(),
        coracoes: Number(cartao.dataset.coracao),
        caveiras: Number(cartao.dataset.caveira)
    })).filter(pessoa => pessoa.nome || pessoa.coracoes || pessoa.caveiras);
    campoSalvo.value = pessoas.length ? JSON.stringify(pessoas) : '';
}

// Avisa a ficha que houve alteração (aviso de "dados não salvos")
const marcarAlterado = () => lista.dispatchEvent(new Event('input', { bubbles: true }));

function criarCartao(pessoa = {}) {
    const cartao = document.createElement('article');
    cartao.className = 'cartaoPessoa';
    cartao.dataset.coracao = limitar(pessoa.coracoes);
    cartao.dataset.caveira = cartao.dataset.coracao > 0 ? 0 : limitar(pessoa.caveiras);

    // Nome + remover
    const topo = document.createElement('div');
    topo.className = 'topoPessoa';
    const nome = document.createElement('input');
    Object.assign(nome, { type: 'text', className: 'nomePessoa', maxLength: 60, placeholder: 'Nome', value: pessoa.nome ?? '' });
    nome.setAttribute('aria-label', 'Nome da pessoa');
    nome.addEventListener('input', guardar);

    const remover = document.createElement('button');
    Object.assign(remover, { type: 'button', className: 'removerPessoa', textContent: '✕', title: 'Remover pessoa' });
    remover.setAttribute('aria-label', 'Remover pessoa');
    remover.addEventListener('click', () => {
        cartao.remove();
        guardar();
        atualizarBotaoNova();
        marcarAlterado();
    });
    topo.append(nome, remover);

    cartao.append(topo, linhaDeMarcas(cartao, 'coracao'), linhaDeMarcas(cartao, 'caveira'));
    atualizarMarcas(cartao); // pinta as marcas salvas
    return cartao;
}

// Uma linha com 3 corações ou 3 caveiras. Clicar na 2ª deixa 2 marcadas;
// clicar de novo na última marcada desmarca ela.
function linhaDeMarcas(cartao, tipo) {
    const linha = document.createElement('div');
    linha.className = `linhaMarcas linha-${tipo}`;
    linha.setAttribute('role', 'group');
    linha.setAttribute('aria-label', NOMES[tipo][1]);

    for (let i = 1; i <= MAX_MARCAS; i++) {
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = `marca marca-${tipo}`;
        botao.dataset.valor = i;
        if (IMAGENS[tipo]) {
            const imagem = document.createElement('img');
            Object.assign(imagem, { src: encodeURI(IMAGENS[tipo]), alt: '', draggable: false });
            botao.appendChild(imagem);
        } else {
            botao.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[tipo]}</svg>`;
        }
        botao.setAttribute('aria-label', `${i} ${NOMES[tipo][i > 1 ? 1 : 0]}`);
        botao.addEventListener('click', () => {
            if (somenteLeitura) return;
            const atual = Number(cartao.dataset[tipo]);
            cartao.dataset[tipo] = atual === i ? i - 1 : i;
            // afeto ou rivalidade: marcar um lado apaga o outro
            if (Number(cartao.dataset[tipo]) > 0) cartao.dataset[tipo === 'coracao' ? 'caveira' : 'coracao'] = 0;
            atualizarMarcas(cartao);
            guardar();
            marcarAlterado();
        });
        linha.appendChild(botao);
    }
    return linha;
}

function atualizarMarcas(cartao) {
    for (const botao of cartao.querySelectorAll('.marca')) {
        const tipo = botao.classList.contains('marca-coracao') ? 'coracao' : 'caveira';
        const marcada = Number(botao.dataset.valor) <= Number(cartao.dataset[tipo]);
        botao.classList.toggle('marcada', marcada);
        botao.setAttribute('aria-pressed', String(marcada));
    }
}

function atualizarBotaoNova() {
    const cheio = lista.children.length >= MAX_PESSOAS;
    botaoNova.disabled = cheio;
    botaoNova.textContent = cheio ? `Limite de ${MAX_PESSOAS} pessoas` : '+ Nova pessoa importante';
}

botaoNova.addEventListener('click', () => {
    if (lista.children.length >= MAX_PESSOAS) return;
    const cartao = criarCartao();
    lista.append(cartao);
    atualizarBotaoNova();
    cartao.querySelector('.nomePessoa').focus();
});

// Ficha de outro jogador (o mestre consultando): só leitura
function aplicarSomenteLeitura() {
    if (!somenteLeitura) return;
    botaoNova.hidden = true;
    for (const campo of lista.querySelectorAll('.nomePessoa')) campo.readOnly = true;
    for (const botao of lista.querySelectorAll('.removerPessoa')) botao.hidden = true;
    for (const botao of lista.querySelectorAll('.marca')) botao.disabled = true;
}

// Monta os cartões a partir do que foi salvo (ao abrir e ao limpar a ficha)
function montar() {
    lista.replaceChildren(...lerSalvos().slice(0, MAX_PESSOAS).map(criarCartao));
    if (!lista.children.length && !somenteLeitura) lista.append(criarCartao());
    atualizarBotaoNova();
    aplicarSomenteLeitura();
}

// Este script espera o scriptFicha.js terminar (import acima): a ficha já foi carregada
montar();
document.addEventListener('fichaCarregada', montar); // "Limpar" também avisa
