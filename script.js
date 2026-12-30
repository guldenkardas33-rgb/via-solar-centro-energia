/* ============================================================
   VIA SOLAR - SCRIPT.JS
   Vanilla JS | Zero dependências | Performance first
   ============================================================ */

(function () {
  'use strict';

  /* ============================================================
     CONFIGURAÇÕES GLOBAIS
     ============================================================ */
  const CONFIG = {
    // Tarifa média de energia no Brasil (R$/kWh) - ajustável
    tarifaKwh: 0.95,
    // Irradiação solar média (horas de sol pleno/dia) - noroeste paulista
    hsp: 5.2,
    // Fator de perda do sistema (eficiência global)
    fatorPerda: 0.80,
    // Custo médio por kWp instalado (R$)
    custoPorKwp: 5500,
    // Dias por mês
    diasMes: 30,
    // Economia máxima possível (limitada pela taxa mínima)
    economiaMaxima: 0.95,
    // Prazo de payback máximo (anos)
    paybackMax: 25
  };

  /* ============================================================
     UTILITÁRIOS
     ============================================================ */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const formatBRL = (value) =>
    value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });

  const formatNumber = (value, decimals = 0) =>
    value.toLocaleString('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });

  const debounce = (fn, delay = 200) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  };

  /* ============================================================
     HEADER - SCROLL EFFECT
     ============================================================ */
  function initHeaderScroll() {
    const header = $('#header');
    if (!header) return;

    const onScroll = () => {
      if (window.scrollY > 20) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ============================================================
     MENU MOBILE - HAMBURGER
     ============================================================ */
  function initMobileMenu() {
    const hamburger = $('#hamburger');
    const nav = $('#nav');
    if (!hamburger || !nav) return;

    const toggleMenu = (forceState) => {
      const isOpen = forceState !== undefined ? forceState : !nav.classList.contains('active');
      nav.classList.toggle('active', isOpen);
      hamburger.classList.toggle('active', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
      hamburger.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
      document.body.style.overflow = isOpen ? 'hidden' : '';
    };

    hamburger.addEventListener('click', () => toggleMenu());

    // Fecha ao clicar em um link do menu
    $$('.nav__link', nav).forEach((link) => {
      link.addEventListener('click', () => toggleMenu(false));
    });

    // Fecha ao clicar fora
    document.addEventListener('click', (e) => {
      if (!nav.classList.contains('active')) return;
      if (!nav.contains(e.target) && !hamburger.contains(e.target)) {
        toggleMenu(false);
      }
    });

    // Fecha com ESC
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('active')) {
        toggleMenu(false);
        hamburger.focus();
      }
    });
  }

  /* ============================================================
     NAV LINK ATIVO POR SEÇÃO VISÍVEL
     ============================================================ */
  function initActiveNavLink() {
    const sections = $$('section[id]');
    const navLinks = $$('.nav__link');
    if (!sections.length || !navLinks.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            const isActive = link.getAttribute('href') === `#${id}`;
            link.classList.toggle('active', isActive);
          });
        });
      },
      {
        rootMargin: '-40% 0px -55% 0px',
        threshold: 0
      }
    );

    sections.forEach((section) => observer.observe(section));
  }

  /* ============================================================
     CONTADOR ANIMADO - HERO
     ============================================================ */
  function initCounters() {
    const counters = $$('[data-count]');
    if (!counters.length) return;

    const animateCounter = (el) => {
      const target = parseInt(el.getAttribute('data-count'), 10);
      const duration = 2000;
      const start = performance.now();

      const update = (now) => {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        // Easing out-expo para desacelerar no final
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(eased * target);

        el.textContent = current.toLocaleString('pt-BR');

        if (progress < 1) {
          requestAnimationFrame(update);
        } else {
          el.textContent = target.toLocaleString('pt-BR');
        }
      };

      requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !entry.target.dataset.animated) {
            entry.target.dataset.animated = 'true';
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach((counter) => observer.observe(counter));
  }

  /* ============================================================
     FILTRO DE PRODUTOS
     ============================================================ */
  function initProductFilter() {
    const filtros = $$('.filtro');
    const cards = $$('.produto-card');
    if (!filtros.length || !cards.length) return;

    filtros.forEach((filtro) => {
      filtro.addEventListener('click', () => {
        const categoria = filtro.getAttribute('data-filtro');

        // Atualiza estado dos botões
        filtros.forEach((f) => {
          const isActive = f === filtro;
          f.classList.toggle('active', isActive);
          f.setAttribute('aria-selected', String(isActive));
        });

        // Filtra cards com animação suave
        cards.forEach((card) => {
          const cardCategoria = card.getAttribute('data-categoria');
          const deveMostrar = categoria === 'todos' || cardCategoria === categoria;

          if (deveMostrar) {
            card.classList.remove('hidden');
            // Re-trigger da animação
            card.style.animation = 'none';
            card.offsetHeight; // force reflow
            card.style.animation = 'card-appear 0.4s ease forwards';
          } else {
            card.classList.add('hidden');
          }
        });
      });
    });

    // Injeta keyframes dinamicamente (evita duplicação no CSS)
    if (!document.getElementById('card-appear-keyframes')) {
      const style = document.createElement('style');
      style.id = 'card-appear-keyframes';
      style.textContent = `
        @keyframes card-appear {
          from { opacity: 0; transform: translateY(20px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `;
      document.head.appendChild(style);
    }
  }

  /* ============================================================
     SIMULADOR DE ECONOMIA SOLAR
     ============================================================ */
  function initSimulador() {
    const form = $('#simuladorForm');
    const resultado = $('#simuladorResultado');
    if (!form || !resultado) return;

    const campos = {
      sistema: $('#resSistema'),
      economia: $('#resEconomia'),
      economia5: $('#resEconomia5'),
      payback: $('#resPayback')
    };

    const calcularSimulacao = (contaLuz, estado, tipoImovel) => {
      // 1. Consumo mensal estimado (kWh)
      const consumoMensal = contaLuz / CONFIG.tarifaKwh;

      // 2. Potência do sistema (kWp) necessária
      // Fórmula: kWp = consumo / (HSP * dias * fatorPerda)
      const geracaoPorKwp = CONFIG.hsp * CONFIG.diasMes * CONFIG.fatorPerda;
      let kwpNecessario = consumoMensal / geracaoPorKwp;

      // 3. Arredonda para cima em múltiplos de 0,55 (tamanho de módulo padrão)
      const moduloWp = 0.55;
      const qtdModulos = Math.ceil(kwpNecessario / moduloWp);
      const kwpFinal = +(qtdModulos * moduloWp).toFixed(2);

      // 4. Investimento estimado
      const investimento = kwpFinal * CONFIG.custoPorKwp;

      // 5. Economia mensal estimada
      // Na prática, o cliente ainda paga a taxa mínima (~R$ 50-80)
      // Aplicamos fator de 0,90 para considerar a taxa mínima e impostos
      const economiaMensal = contaLuz * CONFIG.economiaMaxima * 0.92;

      // 6. Economia em 5 anos (com reajuste anual médio de 8% da tarifa)
      let economia5Anos = 0;
      for (let ano = 0; ano < 5; ano++) {
        economia5Anos += economiaMensal * 12 * Math.pow(1.08, ano);
      }

      // 7. Payback simples (anos)
      const payback = investimento / (economiaMensal * 12);
      const paybackArredondado = Math.min(payback, CONFIG.paybackMax);

      // 8. Ajustes por tipo de imóvel (leve variação)
      const ajustePorTipo = {
        residencial: 1.0,
        comercial: 1.05,
        rural: 1.1,
        industrial: 1.08
      };
      const fatorTipo = ajustePorTipo[tipoImovel] || 1.0;
      const kwpAjustado = +(kwpFinal * fatorTipo).toFixed(2);

      return {
        kwp: kwpAjustado,
        qtdModulos,
        economiaMensal: economiaMensal * fatorTipo,
        economia5Anos: economia5Anos * fatorTipo,
        payback: paybackArredondado,
        investimento
      };
    };

    const validarCampo = (valor, min, max) => {
      const num = parseFloat(valor);
      return !isNaN(num) && num >= min && num <= max;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const contaLuzEl = $('#contaLuz');
      const estadoEl = $('#estado');
      const tipoEl = $('#tipoImovel');

      const contaLuz = parseFloat(contaLuzEl.value);

      // Validação
      if (!validarCampo(contaLuzEl.value, 50, 50000)) {
        contaLuzEl.focus();
        contaLuzEl.style.borderColor = '#EF4444';
        contaLuzEl.style.boxShadow = '0 0 0 4px rgba(239, 68, 68, 0.15)';

        setTimeout(() => {
          contaLuzEl.style.borderColor = '';
          contaLuzEl.style.boxShadow = '';
        }, 2000);

        alert('Por favor, informe um valor entre R$ 50 e R$ 50.000.');
        return;
      }

      const resultadoCalc = calcularSimulacao(
        contaLuz,
        estadoEl.value,
        tipoEl.value
      );

      // Renderiza resultado
      campos.sistema.textContent = `${formatNumber(resultadoCalc.kwp, 2)} kWp`;
      campos.economia.textContent = `${formatBRL(resultadoCalc.economiaMensal)}/mês`;
      campos.economia5.textContent = formatBRL(resultadoCalc.economia5Anos);
      campos.payback.textContent = `${formatNumber(resultadoCalc.payback, 1)} anos`;

      // Mostra resultado
      resultado.hidden = false;

      // Scroll suave até o resultado
      setTimeout(() => {
        resultado.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);

      // Guarda dados da simulação para o formulário de contato
      window.__viaSolarSimulacao = resultadoCalc;
    });

    // Limpa erro ao digitar
    const contaLuzEl = $('#contaLuz');
    if (contaLuzEl) {
      contaLuzEl.addEventListener('input', () => {
        contaLuzEl.style.borderColor = '';
        contaLuzEl.style.boxShadow = '';
      });
    }
  }

  /* ============================================================
     MÁSCARA DE TELEFONE
     ============================================================ */
  function initPhoneMask() {
    const telInput = $('#telefone');
    if (!telInput) return;

    const aplicarMascara = (value) => {
      const digits = value.replace(/\D/g, '').slice(0, 11);

      if (digits.length === 0) return '';
      if (digits.length <= 2) return `(${digits}`;
      if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
      if (digits.length <= 10)
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    };

    telInput.addEventListener('input', (e) => {
      const cursorPos = e.target.selectionStart;
      const oldValue = e.target.value;
      const newValue = aplicarMascara(oldValue);
      e.target.value = newValue;

      // Ajusta posição do cursor (se o usuário apagou, mantém o mais próximo possível)
      if (oldValue.length > newValue.length) {
        e.target.setSelectionRange(cursorPos - 1, cursorPos - 1);
      }
    });

    // Formata ao colar
    telInput.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData || window.clipboardData).getData('text');
      telInput.value = aplicarMascara(pasted);
    });
  }

  /* ============================================================
     VALIDAÇÃO E ENVIO DO FORMULÁRIO DE CONTATO
     ============================================================ */
  function initContatoForm() {
    const form = $('#contatoForm');
    if (!form) return;

    const validarEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const validarTelefone = (tel) => tel.replace(/\D/g, '').length >= 10;

    const marcarErro = (el, message) => {
      el.style.borderColor = '#EF4444';
      el.style.boxShadow = '0 0 0 4px rgba(239, 68, 68, 0.15)';
      el.setAttribute('aria-invalid', 'true');

      // Remove erro anterior
      const existingError = el.parentElement.querySelector('.form-error');
      if (existingError) existingError.remove();

      const errorEl = document.createElement('small');
      errorEl.className = 'form-error';
      errorEl.style.cssText = 'color:#EF4444;font-size:0.75rem;margin-top:0.25rem;display:block;';
      errorEl.textContent = message;
      el.parentElement.appendChild(errorEl);
    };

    const limparErro = (el) => {
      el.style.borderColor = '';
      el.style.boxShadow = '';
      el.removeAttribute('aria-invalid');
      const errorEl = el.parentElement.querySelector('.form-error');
      if (errorEl) errorEl.remove();
    };

    // Limpa erros ao digitar
    $$('.form-input', form).forEach((input) => {
      input.addEventListener('input', () => limparErro(input));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const nome = $('#nome');
      const email = $('#email');
      const telefone = $('#telefone');
      let isValid = true;

      // Nome
      if (!nome.value.trim() || nome.value.trim().length < 3) {
        marcarErro(nome, 'Informe seu nome completo (mínimo 3 caracteres).');
        isValid = false;
      }

      // Email
      if (!validarEmail(email.value.trim())) {
        marcarErro(email, 'Informe um e-mail válido.');
        isValid = false;
      }

      // Telefone
      if (!validarTelefone(telefone.value)) {
        marcarErro(telefone, 'Informe um telefone com DDD.');
        isValid = false;
      }

      if (!isValid) {
        const primeiroErro = form.querySelector('[aria-invalid="true"]');
        if (primeiroErro) primeiroErro.focus();
        return;
      }

      // Simulação de envio (aqui você integraria com backend, Formspree, EmailJS, etc.)
      const btn = form.querySelector('button[type="submit"]');
      const btnOriginalText = btn.textContent;

      btn.disabled = true;
      btn.textContent = '⏳ Enviando...';
      btn.style.opacity = '0.7';

      setTimeout(() => {
        // Feedback de sucesso
        const sucesso = document.createElement('div');
        sucesso.style.cssText = `
          padding: 1rem;
          background: #DCFCE7;
          color: #15803D;
          border-radius: 12px;
          border-left: 4px solid #22C55E;
          font-weight: 600;
          text-align: center;
          margin-bottom: 1rem;
          animation: fade-in 0.3s ease;
        `;
        sucesso.textContent = '✅ Mensagem enviada! Entraremos em contato em até 24h úteis.';
        form.prepend(sucesso);

        form.reset();
        btn.disabled = false;
        btn.textContent = btnOriginalText;
        btn.style.opacity = '';

        setTimeout(() => sucesso.remove(), 6000);

        // (Opcional) Enviar para WhatsApp automaticamente
        // window.open(`https://wa.me/551736314677?text=...`, '_blank');
      }, 1500);
    });
  }

  /* ============================================================
     FAQ - ACCORDION (fecha outros ao abrir um)
     ============================================================ */
  function initFaqAccordion() {
    const faqItems = $$('.faq-item');
    if (!faqItems.length) return;

    faqItems.forEach((item) => {
      item.addEventListener('toggle', () => {
        if (!item.open) return;

        // Fecha os outros
        faqItems.forEach((other) => {
          if (other !== item && other.open) {
            other.open = false;
          }
        });
      });
    });
  }

  /* ============================================================
     SCROLL SUAVE PARA ÂNCORAS (fallback para browsers antigos)
     ============================================================ */
  function initSmoothScroll() {
    $$('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (href === '#' || href === '') return;

        const target = document.querySelector(href);
        if (!target) return;

        // Se tem scroll-behavior: smooth no CSS, o browser já faz
        // Mas garantimos o funcionamento em navegadores antigos
        const suportaSmooth = 'scrollBehavior' in document.documentElement.style;
        if (!suportaSmooth) {
          e.preventDefault();
          const top = target.getBoundingClientRect().top + window.pageYOffset - 80;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      });
    });
  }

  /* ============================================================
     ANO ATUAL NO FOOTER
     ============================================================ */
  function initFooterYear() {
    const el = $('#anoAtual');
    if (!el) return;
    el.textContent = new Date().getFullYear();
  }

  /* ============================================================
     LAZY LOAD DE ELEMENTOS COM FADE-IN
     ============================================================ */
  function initRevealOnScroll() {
    // Ignora se prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const elementos = $$('.beneficio-card, .produto-card, .processo-step, .depoimento-card, .privacidade__block');
    if (!elementos.length) return;

    // Estado inicial (via JS para não quebrar sem JS)
    elementos.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(24px)';
      el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            // Delay escalonado para efeito cascata
            const index = elementos.indexOf(el);
            const delay = (index % 4) * 80;

            setTimeout(() => {
              el.style.opacity = '1';
              el.style.transform = 'translateY(0)';
            }, delay);

            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -50px 0px' }
    );

    elementos.forEach((el) => observer.observe(el));
  }

  /* ============================================================
     BOTÃO WHATSAPP - MENSAGEM PRÉ-PREENCHIDA COM CONTEXTO
     ============================================================ */
  function initWhatsAppContext() {
    const whatsappButtons = $$('a[href*="wa.me"]');
    if (!whatsappButtons.length) return;

    whatsappButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        // Se houver simulação feita, envia mensagem com contexto
        if (window.__viaSolarSimulacao) {
          const sim = window.__viaSolarSimulacao;
          const msg = encodeURIComponent(
            `Olá! Fiz uma simulação no site da Via Solar e quero saber mais.\n\n` +
            `📊 *Minha simulação:*\n` +
            `• Sistema recomendado: ${formatNumber(sim.kwp, 2)} kWp\n` +
            `• Economia estimada: ${formatBRL(sim.economiaMensal)}/mês\n` +
            `• Payback: ${formatNumber(sim.payback, 1)} anos\n\n` +
            `Pode me enviar uma proposta?`
          );
          btn.href = `https://wa.me/551736314677?text=${msg}`;
        } else {
          const msg = encodeURIComponent(
            'Olá! Vim pelo site da Via Solar e gostaria de saber mais sobre energia solar.'
          );
          btn.href = `https://wa.me/551736314677?text=${msg}`;
        }
      });
    });
  }

  /* ============================================================
     BOTÃO "SABER MAIS" DOS PRODUTOS - PRÉ-SELECIONA NO CONTATO
     ============================================================ */
  function initProdutoCTAs() {
    const produtoButtons = $$('.produto-card .btn');
    const mensagemEl = $('#mensagem');

    produtoButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.produto-card');
        if (!card || !mensagemEl) return;

        const titulo = $('.produto-card__title', card)?.textContent?.trim() || '';
        mensagemEl.value = `Tenho interesse no produto: ${titulo}. Gostaria de mais informações e uma proposta.`;
      });
    });
  }

  /* ============================================================
     PERSISTÊNCIA DE FORMULÁRIO (rascunho)
     ============================================================ */
  function initFormDraft() {
    const form = $('#contatoForm');
    if (!form) return;

    const campos = ['nome', 'email', 'telefone', 'cidade', 'mensagem'];
    const storageKey = 'viasolar_contato_draft';

    // Restaura rascunho
    try {
      const draft = JSON.parse(localStorage.getItem(storageKey) || '{}');
      campos.forEach((name) => {
        const el = form.querySelector(`[name="${name}"]`);
        if (el && draft[name]) el.value = draft[name];
      });
    } catch (e) {
      // Silencioso - localStorage pode estar bloqueado
    }

    // Salva ao digitar (debounced)
    const salvarDraft = debounce(() => {
      const data = {};
      campos.forEach((name) => {
        const el = form.querySelector(`[name="${name}"]`);
        if (el) data[name] = el.value;
      });
      try {
        localStorage.setItem(storageKey, JSON.stringify(data));
      } catch (e) {}
    }, 500);

    form.addEventListener('input', salvarDraft);

    // Limpa rascunho ao enviar com sucesso
    form.addEventListener('submit', () => {
      setTimeout(() => {
        try {
          localStorage.removeItem(storageKey);
        } catch (e) {}
      }, 2000);
    });
  }

  /* ============================================================
     INICIALIZAÇÃO GERAL
     ============================================================ */
  function init() {
    // Verifica se o DOM já está pronto
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
      bootstrap();
    }
  }

  function bootstrap() {
    try {
      initHeaderScroll();
      initMobileMenu();
      initActiveNavLink();
      initCounters();
      initProductFilter();
      initSimulador();
      initPhoneMask();
      initContatoForm();
      initFaqAccordion();
      initSmoothScroll();
      initFooterYear();
      initRevealOnScroll();
      initWhatsAppContext();
      initProdutoCTAs();
      initFormDraft();

      console.info(
        '%c☀️ Via Solar - Site carregado com sucesso',
        'color:#F97316;font-size:14px;font-weight:bold;padding:4px;'
      );
    } catch (error) {
      console.error('❌ Erro ao inicializar o site:', error);
    }
  }

  // Start
  init();
})();
