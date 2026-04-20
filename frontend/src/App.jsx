import { useState, useEffect, useCallback } from 'react';
import api from './api';
import './App.css';

const STATUS_COLORS = {
  DUPLICADO:  { bg: '#e0e7ff', color: '#991b1b', label: 'Duplicado'  },
  ERRO:       { bg: '#fee2e2', color: '#991b1b', label: 'Erro'       },
  SUCESSO:  { bg: '#d1fae5', color: '#065f46', label: 'Sucesso'  },
};

function Badge({ status }) {
  const statusKey = status?.toUpperCase();

  const classes = {
    SUCESSO: "badgeStatus badgeStatusSucesso",
    ERRO: "badgeStatus badgeStatusErro",
    DUPLICADO: "badgeStatus badgeStatusDuplicado",
  };

  return (
    <span className={classes[statusKey] || "badgeStatus"}>
      {STATUS_COLORS[statusKey]?.label || status}
    </span>
  );
}

export default function App() {
  const [pagamentos, setPagamentos] = useState([]);
  const [logs, setLogs] = useState([]);
  const [filtroStatus, setFiltroStatus] = useState('');
  const [filtroContrato, setFiltroContrato] = useState("");
  const [filtroStatusLogs, setFiltroStatusLogs] = useState("");
  const [filtroContratoLogs, setFiltroContratoLogs] = useState('');
  const [aba, setAba] = useState('pagamentos');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [opcoesStatus, setOpcoesStatus] = useState(["SUCESSO", "ERRO"]);
  
  const buscarPagamentos = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const resPag = await 
        api.get('/webhooks/pagamentos', {
          params: {
            ...(filtroStatus && { status: filtroStatus }),
            ...(filtroContrato && { idContrato: filtroContrato }),
          },
        })
      setPagamentos(resPag.data);
      resPag.data.forEach((p) => {
        if (
          p.status != null &&
          p.status !== "" &&
          p.status.toUpperCase() !== "ERRO" &&
          p.status.toUpperCase() !== "SUCESSO"
        ) {
          setOpcoesStatus((prev) =>
            prev.includes(p.status.toUpperCase())
              ? prev
              : [...prev, p.status.toUpperCase()],
          );
        }
      });
    } catch (e) {
      setErro('Erro ao conectar com o backend. Verifique se ele está rodando.');
    } finally {
      setLoading(false);
    }
  }, [filtroStatus, filtroContrato]);


  const buscarLogs = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const resLogs = await 
        api.get('/webhooks/logs', {
          params: {
            ...(filtroStatusLogs && { status: filtroStatusLogs }),
            ...(filtroContratoLogs && { idContrato: filtroContratoLogs}),
          },
        });      
      setLogs(resLogs.data);
    } catch (e) {
      setErro('Erro ao conectar com o backend. Verifique se ele está rodando.');
    } finally {
      setLoading(false);
    }
  }, [filtroStatusLogs, filtroContratoLogs]);

 useEffect(() => {
  buscarPagamentos();
  buscarLogs();
  const intervalo = setInterval(() => {
    buscarLogs();
    buscarPagamentos();
  }, 10000);
  return () => clearInterval(intervalo);
}, [buscarLogs, buscarPagamentos]);

  const temErros = logs.some(l => l.status == 'ERRO' || l.statusContrato == 'ERRO') 
                    || pagamentos.some(p => p.status == 'ERRO');

  return (
    <div className="painelContainer">
      <h1 className="painelTitulo">Painel de Webhooks de Pagamento</h1>

      <p className="painelSubtitulo">
        Atualização automática a cada 10 segundos
      </p>

      {temErros && (
        <div className="alertaErro">
          <strong>Atenção:</strong> Existem eventos com erro no processamento.
        </div>
      )}

      {erro && <div className="divErro">{erro}</div>}

      <div className="filtrosContainer">
        {aba === "pagamentos" && (
          <>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="campoFiltro"
            >
              <option value="">Todos os status</option>
              {opcoesStatus
                .map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
            </select>

            <input
              type="text"
              placeholder="Filtrar por ID do Contrato"
              value={filtroContrato}
              onChange={(e) => setFiltroContrato(e.target.value)}
              className="campoFiltro campoFiltroContrato"
            />
          </>
        )}

        {aba === "logs" && (
          <>
            <select
              value={filtroStatusLogs}
              onChange={(e) => setFiltroStatusLogs(e.target.value)}
              className="campoFiltro"
            >
              <option value="">Todos os status</option>
              <option value="SUCESSO">Sucesso</option>
              <option value="ERRO">Erro/Duplicado</option>
            </select>

            <input
              type="text"
              placeholder="Filtrar por ID do Contrato"
              value={filtroContratoLogs}
              onChange={(e) => setFiltroContratoLogs(e.target.value)}
              className="campoFiltro campoFiltroContrato"
            />
          </>
        )}

        <button
          onClick={() => {
            buscarPagamentos();
            buscarLogs();
          }}
          className="botaoAtualizar"
        >
          {loading ? "Buscando..." : "Atualizar"}
        </button>
      </div>

      <div className="tabsContainer">
        {["pagamentos", "logs"].map((a) => (
          <button
            key={a}
            onClick={() => setAba(a)}
            className={`abaBotao ${aba === a ? "abaBotaoAtiva" : ""}`}
          >
            {a === "pagamentos"
              ? `Status Contratos (${pagamentos.length})`
              : `Logs Brutos (${logs.length})`}
          </button>
        ))}
      </div>

      {aba === "pagamentos" && (
        <table
          style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}
        >
          <thead>
            <tr className="tabelaCabecalhoLinha">
              {[
                "ID Contrato",
                "Status",
                "Valor Total",
                "Data Criação",
                "Data da Ultima Atualização",
              ].map((h) => (
                <th key={h} className="tabelaCabecalhoColuna">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pagamentos.length === 0 ? (
              <tr>
                <td colSpan={4} className="tabelaSemResultados">
                  Nenhum pagamento encontrado.
                </td>
              </tr>
            ) : (
              pagamentos.map((p) => (
                <tr key={p.idContrato} className="tabelaLinha">
                  <td className="tabelaCelula tabelaCelulaDestaque">
                    {p.idContrato}
                  </td>

                  <td className="tabelaCelula">
                    <Badge status={p.status} />
                  </td>

                  <td className="tabelaCelula">
                    R$ {Number(p.valorTotal).toFixed(2)}
                  </td>

                  <td className="tabelaCelula tabelaCelulaData">
                    {new Date(p.dataCriacao).toLocaleString("pt-BR")}
                  </td>

                  <td className="tabelaCelula tabelaCelulaData">
                    {new Date(p.dataUltimaAtualizacao).toLocaleString("pt-BR")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {aba === "logs" && (
        <table className="tabela">
          <thead>
            <tr className="tabelaCabecalhoLinha">
              {[
                "ID",
                "ID Transação",
                "ID Contrato",
                "Valor",
                "Status",
                "Status do Contrato",
                "Data Registro",
              ].map((h) => (
                <th key={h} className="tabelaCabecalhoColuna">
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={7} className="tabelaSemResultados">
                  Nenhum log encontrado.
                </td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr
                  key={l.id}
                  className={`tabelaLinha ${l.status === "ERRO" ? "tabelaLinhaErro" : ""}`}
                >
                  <td className="tabelaCelula">{l.id}</td>

                  <td className="tabelaCelula tabelaCelulaPequena">
                    {l.idTransacao}
                  </td>

                  <td className="tabelaCelula tabelaCelulaPequena">
                    {l.idContrato}
                  </td>

                  <td className="tabelaCelula">
                    R$ {Number(l.valor).toFixed(2)}
                  </td>

                  <td className="tabelaCelula">
                    <Badge status={l.status} />
                  </td>

                  <td className="tabelaCelula">
                    <Badge status={l.statusContrato} />
                  </td>

                  <td className="tabelaCelula tabelaCelulaPequena">
                    {new Date(l.dataRegistro).toLocaleString("pt-BR")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}