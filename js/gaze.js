/* gaze.js — proteção contra acionamento duplo (seção 4, regra 9).
   No Modo A o clique vem do Controle por olhar do Windows; aqui só garantimos
   que o mesmo alvo não seja ativado duas vezes em seguida.
   Na Fase 3 (Modo B) o dwell interno também ficará neste arquivo. */
const Gaze = (() => {
  const LOCK_MS = 600;            // tempo em que o mesmo alvo fica bloqueado
  const lockedUntil = new Map();  // chave do alvo -> instante de liberação
  let globalUntil = 0;            // bloqueio curto entre QUALQUER dois alvos (clique duplicado do Windows em casa vizinha)

  /** Executa `action` se o alvo `key` não estiver bloqueado; devolve se executou. */
  function activate(key, action) {
    const now = performance.now();
    if (now < globalUntil || now < (lockedUntil.get(key) || 0)) return false;
    globalUntil = now + LOCK_MS;
    lockedUntil.set(key, now + LOCK_MS);
    action();
    return true;
  }

  return { activate, LOCK_MS };
})();
