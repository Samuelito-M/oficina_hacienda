import { Component } from 'react';

export default class Seccion extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.chico) return null;
    return (
      <div className="wrap" style={{ paddingBlock: 24 }}>
        <div className="alert bad" role="alert">
          <b>Esta parte tuvo un problema</b>
          <span>Lo demás de la app sigue funcionando. Prueba otra vez; si sigue pasando, recarga la página. Lo que ya estaba guardado en Google no se pierde.</span>
          <button className="mini solid" onClick={() => this.setState({ error: null })}>
            Intentar otra vez
          </button>
          <a className="mini" href="#inicio" onClick={() => this.setState({ error: null })}>
            Ir a Inicio
          </a>
          <small className="hint">Detalle: {String((this.state.error && this.state.error.message) || this.state.error).slice(0, 160)}</small>
        </div>
      </div>
    );
  }
}
