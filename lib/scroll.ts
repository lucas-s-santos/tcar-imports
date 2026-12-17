import Lenis from "lenis";

// Uma única instância do Lenis para o site inteiro.
// Ela é criada no componente SmoothScroll e usada aqui pelos botões.
let lenis: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

// Rola suavemente até a seção com esse id (duration em segundos).
export function scrollToSection(id: string, duration = 1.4) {
  const target = document.getElementById(id);
  if (!target) return;

  if (lenis) {
    lenis.scrollTo(target, { duration });
  } else {
    target.scrollIntoView({ behavior: "smooth" });
  }
}

// Pula direto para a seção, sem animação (funciona mesmo com a rolagem travada).
export function jumpToSection(id: string) {
  const target = document.getElementById(id);
  if (!target) return;

  if (lenis) {
    lenis.scrollTo(target, { immediate: true, force: true });
  } else {
    target.scrollIntoView();
  }
}

// Trava a rolagem enquanto o loader está na tela.
export function lockScroll(locked: boolean) {
  if (locked) lenis?.stop();
  else lenis?.start();
  document.documentElement.style.overflow = locked ? "hidden" : "";
}
