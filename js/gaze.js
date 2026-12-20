/* gaze.js — proteção contra acionamento duplo (seção 4, regra 9).
   No Modo A o clique vem do Controle por olhar do Windows; aqui só garantimos
   que o mesmo alvo não seja ativado duas vezes em seguida.
   Na Fase 3 (Modo B) o dwell interno também ficará neste arquivo. */
const Olhar = (() => {
  const BLOQUEIO_MS = 600;       // tempo em que o mesmo alvo fica bloqueado
  const bloqueadoAte = new Map(); // chave do alvo -> instante de liberação
  let globalAte = 0;              // bloqueio curto entre QUALQUER dois alvos (clique duplicado do Windows em casa vizinha)

  /** Executa `acao` se o alvo `chave` não estiver bloqueado; devolve se executou. */
  function ativar(chave, acao) {
    const agora = performance.now();
    if (agora < globalAte || agora < (bloqueadoAte.get(chave) || 0)) return false;
    globalAte = agora + BLOQUEIO_MS;
    bloqueadoAte.set(chave, agora + BLOQUEIO_MS);
    acao();
    return true;
  }

  return { ativar, BLOQUEIO_MS };
})();
