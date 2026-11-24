import { Link } from 'react-router-dom';

export function NaoEncontrada() {
  return (
    <main className="login">
      <div className="cartao login__form">
        <h1 className="marca">Página não encontrada</h1>
        <Link className="btn" to="/">
          Voltar ao início
        </Link>
      </div>
    </main>
  );
}