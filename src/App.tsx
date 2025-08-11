import { useState, useEffect } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface Torneio {
  id: number;
  data: string;
  nome: string;
  sala: string;
  buyIn: number;
  premiacao: number;
  lucro: number;
}

interface Transacao {
  id: number;
  data: string;
  tipo: "deposito" | "retirada";
  valor: number;
}

const salas = [
  "WPT Global",
  "CoinPoker",
  "PokerStars",
  "ChampionPoker",
  "YaPoker",
  "PokerStars.es",
  "partypoker",
  "888poker",
  "GGPoker",
  "VangPoker",
];

export default function App() {
  const [torneios, setTorneios] = useState<Torneio[]>([]);
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [data, setData] = useState("");
  const [nome, setNome] = useState("");
  const [sala, setSala] = useState(salas[0]);
  const [buyIn, setBuyIn] = useState(0);
  const [premiacao, setPremiacao] = useState(0);
  const [mesFiltro, setMesFiltro] = useState("");
  const [anoFiltro, setAnoFiltro] = useState("");
  const [salaFiltro, setSalaFiltro] = useState("");
  const [bankrollInicial, setBankrollInicial] = useState(0);
  const [transacaoValor, setTransacaoValor] = useState(0);
  const [transacaoTipo, setTransacaoTipo] = useState<"deposito" | "retirada">("deposito");

  const [torneioEditando, setTorneioEditando] = useState<Torneio | null>(null);

  // Carregar dados salvos
  useEffect(() => {
    const dadosTorneios = localStorage.getItem("torneios");
    if (dadosTorneios) setTorneios(JSON.parse(dadosTorneios));

    const dadosBankroll = localStorage.getItem("bankrollInicial");
    if (dadosBankroll) setBankrollInicial(parseFloat(dadosBankroll));

    const dadosTransacoes = localStorage.getItem("transacoes");
    if (dadosTransacoes) setTransacoes(JSON.parse(dadosTransacoes));
  }, []);

  // Salvar dados
  useEffect(() => {
    localStorage.setItem("torneios", JSON.stringify(torneios));
  }, [torneios]);

  useEffect(() => {
    localStorage.setItem("bankrollInicial", bankrollInicial.toString());
  }, [bankrollInicial]);

  useEffect(() => {
    localStorage.setItem("transacoes", JSON.stringify(transacoes));
  }, [transacoes]);

  function adicionarOuAtualizarTorneio(e: React.FormEvent) {
    e.preventDefault();
    if (buyIn > 10) {
      alert("O buy-in não pode ser maior que $10");
      return;
    }
    const novoOuAtualizado: Torneio = {
      id: torneioEditando ? torneioEditando.id : Date.now(),
      data,
      nome,
      sala,
      buyIn,
      premiacao,
      lucro: premiacao - buyIn,
    };
    if (torneioEditando) {
      setTorneios(
        torneios.map((t) => (t.id === novoOuAtualizado.id ? novoOuAtualizado : t))
      );
      setTorneioEditando(null);
    } else {
      setTorneios([novoOuAtualizado, ...torneios]);
    }
    limparFormularioTorneio();
  }

  function limparFormularioTorneio() {
    setData("");
    setNome("");
    setSala(salas[0]);
    setBuyIn(0);
    setPremiacao(0);
  }

  function adicionarTransacao(e: React.FormEvent) {
    e.preventDefault();
    const novaTransacao: Transacao = {
      id: Date.now(),
      data,
      tipo: transacaoTipo,
      valor: transacaoValor,
    };
    setTransacoes([novaTransacao, ...transacoes]);
    setTransacaoValor(0);
  }

  function deletarTorneio(id: number) {
    if (window.confirm("Tem certeza que deseja deletar este torneio?")) {
      setTorneios(torneios.filter((t) => t.id !== id));
    }
  }

  function carregarParaEdicao(torneio: Torneio) {
    setTorneioEditando(torneio);
    setData(torneio.data);
    setNome(torneio.nome);
    setSala(torneio.sala);
    setBuyIn(torneio.buyIn);
    setPremiacao(torneio.premiacao);
  }

  // Filtro
  const torneiosFiltrados = torneios.filter((t) => {
    const [ano, mes] = t.data.split("-");
    return (
      (mesFiltro ? mes === mesFiltro : true) &&
      (anoFiltro ? ano === anoFiltro : true) &&
      (salaFiltro ? t.sala === salaFiltro : true)
    );
  });

  // Estatísticas
  const totalInvestido = torneiosFiltrados.reduce((acc, t) => acc + t.buyIn, 0);
  const totalGanho = torneiosFiltrados.reduce((acc, t) => acc + t.premiacao, 0);
  const lucroTotal = totalGanho - totalInvestido;

  // Cálculos de transações
  const totalDepositos = transacoes
    .filter((t) => t.tipo === "deposito")
    .reduce((acc, t) => acc + t.valor, 0);
  const totalRetiradas = transacoes
    .filter((t) => t.tipo === "retirada")
    .reduce((acc, t) => acc + t.valor, 0);

  const bankrollAtual = bankrollInicial + lucroTotal + totalDepositos - totalRetiradas;
  const roi = totalInvestido > 0 ? ((lucroTotal / totalInvestido) * 100).toFixed(2) : "0.00";

  // Dados do gráfico
  const graficoLabels = [...torneiosFiltrados]
    .sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime())
    .map((t) => t.data);

  let acumulado = 0;
  const graficoDados = [...torneiosFiltrados]
    .sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime())
    .map((t) => {
      acumulado += t.lucro;
      return acumulado;
    });

  const chartData = {
    labels: graficoLabels,
    datasets: [
      {
        label: "Lucro Acumulado ($)",
        data: graficoDados,
        borderColor: "rgb(37, 99, 235)",
        backgroundColor: "rgba(37, 99, 235, 0.5)",
        tension: 0.2,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-6">
      <h1 className="text-3xl font-bold text-center mb-6 text-blue-400">
        TZ Controle de Grind
      </h1>

      {/* Seção de Bankroll */}
      <div className="max-w-5xl mx-auto mb-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
        <div className="bg-gray-800 p-4 rounded shadow-lg">
          <p className="text-gray-400">Bankroll Inicial</p>
          <input
            type="number"
            value={bankrollInicial}
            onChange={(e) => setBankrollInicial(parseFloat(e.target.value) || 0)}
            className="text-lg font-bold w-full text-center border-b-2 border-gray-700 bg-gray-800 focus:border-blue-400 outline-none text-white"
            step="10"
          />
        </div>
        <div className="bg-gray-800 p-4 rounded shadow-lg">
          <p className="text-gray-400">Bankroll Atual</p>
          <p className={`text-lg font-bold ${bankrollAtual >= 0 ? "text-green-400" : "text-red-400"}`}>
            ${bankrollAtual.toFixed(2)}
          </p>
        </div>
        <div className="bg-gray-800 p-4 rounded shadow-lg">
          <p className="text-gray-400">Total Depósitos</p>
          <p className="text-lg font-bold text-green-400">${totalDepositos.toFixed(2)}</p>
        </div>
        <div className="bg-gray-800 p-4 rounded shadow-lg col-span-1 md:col-span-2">
          <p className="text-gray-400">Total Retiradas</p>
          <p className="text-lg font-bold text-red-400">${totalRetiradas.toFixed(2)}</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Formulário de Torneio */}
        <form
          onSubmit={adicionarOuAtualizarTorneio}
          className="bg-gray-800 p-4 rounded shadow-lg"
        >
          <h2 className="text-xl font-bold mb-4 text-blue-400">Registrar Torneio</h2>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="border border-gray-700 p-2 rounded col-span-2 md:col-span-1 bg-gray-700 text-white"
              required
            />
            <input
              type="text"
              placeholder="Nome do Torneio"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="border border-gray-700 p-2 rounded col-span-2 md:col-span-1 bg-gray-700 text-white"
              required
            />
            <select
              value={sala}
              onChange={(e) => setSala(e.target.value)}
              className="border border-gray-700 p-2 rounded col-span-2 md:col-span-1 bg-gray-700 text-white"
            >
              {salas.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Buy-in ($)"
              value={buyIn}
              onChange={(e) => setBuyIn(parseFloat(e.target.value))}
              step="0.01"
              className="border border-gray-700 p-2 rounded col-span-1 bg-gray-700 text-white"
              required
            />
            <input
              type="number"
              placeholder="Premiação ($)"
              value={premiacao}
              onChange={(e) => setPremiacao(parseFloat(e.target.value))}
              step="0.01"
              className="border border-gray-700 p-2 rounded col-span-1 bg-gray-700 text-white"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700"
          >
            {torneioEditando ? "Salvar Edição" : "Adicionar Torneio"}
          </button>
        </form>

        {/* Formulário de Transações */}
        <form onSubmit={adicionarTransacao} className="bg-gray-800 p-4 rounded shadow-lg">
          <h2 className="text-xl font-bold mb-4 text-blue-400">Registrar Transação</h2>
          <div className="flex gap-4 items-center mb-4">
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="border border-gray-700 p-2 rounded bg-gray-700 text-white"
              required
            />
            <div className="flex-1">
              <input
                type="number"
                placeholder="Valor ($)"
                value={transacaoValor}
                onChange={(e) => setTransacaoValor(parseFloat(e.target.value) || 0)}
                step="0.01"
                className="w-full border border-gray-700 p-2 rounded bg-gray-700 text-white"
                required
              />
            </div>
          </div>
          <div className="flex justify-between items-center mb-4">
            <label className="flex items-center gap-2 text-white">
              <input
                type="radio"
                name="tipoTransacao"
                value="deposito"
                checked={transacaoTipo === "deposito"}
                onChange={() => setTransacaoTipo("deposito")}
                className="form-radio text-green-500"
              />
              Depósito
            </label>
            <label className="flex items-center gap-2 text-white">
              <input
                type="radio"
                name="tipoTransacao"
                value="retirada"
                checked={transacaoTipo === "retirada"}
                onChange={() => setTransacaoTipo("retirada")}
                className="form-radio text-red-500"
              />
              Retirada
            </label>
          </div>
          <button
            type="submit"
            className={`w-full p-2 rounded text-white font-bold transition-colors duration-200 ${
              transacaoTipo === "deposito" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
            }`}
          >
            Adicionar Transação
          </button>
        </form>
      </div>

      {/* Filtros */}
      <div className="max-w-5xl mx-auto mb-4">
        <h2 className="text-xl font-bold mb-2 text-white">Filtros</h2>
        <div className="flex flex-wrap gap-2 justify-center bg-gray-800 p-4 rounded shadow-lg">
          <div className="flex flex-wrap gap-2 justify-center w-full">
            <button
              onClick={() => setSalaFiltro("")}
              className={`px-3 py-1 rounded-full text-sm font-semibold transition-colors duration-200 ${
                salaFiltro === "" ? "bg-blue-600 text-white" : "bg-gray-700 text-gray-200 hover:bg-gray-600"
              }`}
            >
              Todas
            </button>
            {salas.map((s) => (
              <button
                key={s}
                onClick={() => setSalaFiltro(s)}
                className={`px-3 py-1 rounded-full text-sm font-semibold transition-colors duration-200 ${
                  salaFiltro === s ? "bg-blue-600 text-white" : "bg-gray-700 text-gray-200 hover:bg-gray-600"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex gap-4 justify-center w-full mt-2">
            <select
              value={mesFiltro}
              onChange={(e) => setMesFiltro(e.target.value)}
              className="border border-gray-700 p-2 rounded bg-gray-700 text-white"
            >
              <option value="">Todos os meses</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={String(i + 1).padStart(2, "0")}>
                  {String(i + 1).padStart(2, "0")}
                </option>
              ))}
            </select>
            <select
              value={anoFiltro}
              onChange={(e) => setAnoFiltro(e.target.value)}
              className="border border-gray-700 p-2 rounded bg-gray-700 text-white"
            >
              <option value="">Todos os anos</option>
              {[...new Set(torneios.map((t) => t.data.split("-")[0]))].map((ano) => (
                <option key={ano} value={ano}>
                  {ano}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="max-w-5xl mx-auto mb-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        <div className="bg-gray-800 p-4 rounded shadow-lg">
          <p className="text-gray-400">Investido</p>
          <p className="text-lg font-bold text-white">${totalInvestido.toFixed(2)}</p>
        </div>
        <div className="bg-gray-800 p-4 rounded shadow-lg">
          <p className="text-gray-400">Ganho</p>
          <p className="text-lg font-bold text-white">${totalGanho.toFixed(2)}</p>
        </div>
        <div className="bg-gray-800 p-4 rounded shadow-lg">
          <p className="text-gray-400">Lucro</p>
          <p className={`text-lg font-bold ${lucroTotal >= 0 ? "text-green-400" : "text-red-400"}`}>
            ${lucroTotal.toFixed(2)}
          </p>
        </div>
        <div className="bg-gray-800 p-4 rounded shadow-lg">
          <p className="text-gray-400">ROI</p>
          <p className="text-lg font-bold text-white">{roi}%</p>
        </div>
      </div>

      {/* Gráfico */}
      <div className="max-w-5xl mx-auto bg-gray-800 p-4 rounded shadow-lg mb-6">
        <Line data={chartData} />
      </div>

      {/* Tabelas */}
      <div className="max-w-5xl mx-auto overflow-x-auto">
        <h2 className="text-xl font-bold mb-2 text-white">Histórico de Transações</h2>
        <table className="w-full bg-gray-800 border-collapse rounded shadow-lg mb-6">
          <thead>
            <tr className="bg-gray-700">
              <th className="p-2 border-b border-gray-600">Data</th>
              <th className="p-2 border-b border-gray-600">Tipo</th>
              <th className="p-2 border-b border-gray-600">Valor</th>
            </tr>
          </thead>
          <tbody>
            {transacoes.map((t) => (
              <tr key={t.id} className="text-center hover:bg-gray-700">
                <td className="p-2 border-b border-gray-700">{t.data}</td>
                <td className="p-2 border-b border-gray-700">
                  <span
                    className={`font-bold ${t.tipo === "deposito" ? "text-green-400" : "text-red-400"}`}
                  >
                    {t.tipo === "deposito" ? "Depósito" : "Retirada"}
                  </span>
                </td>
                <td className={`p-2 border-b border-gray-700 ${t.tipo === "deposito" ? "text-green-400" : "text-red-400"}`}>
                  ${t.valor.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="max-w-5xl mx-auto overflow-x-auto">
        <h2 className="text-xl font-bold mb-2 text-white">Histórico de Torneios</h2>
        <table className="w-full bg-gray-800 border-collapse rounded shadow-lg">
          <thead>
            <tr className="bg-gray-700">
              <th className="p-2 border-b border-gray-600">Data</th>
              <th className="p-2 border-b border-gray-600">Nome</th>
              <th className="p-2 border-b border-gray-600">Sala</th>
              <th className="p-2 border-b border-gray-600">Buy-in</th>
              <th className="p-2 border-b border-gray-600">Premiação</th>
              <th className="p-2 border-b border-gray-600">Lucro</th>
              <th className="p-2 border-b border-gray-600">Ações</th>
            </tr>
          </thead>
          <tbody>
            {torneiosFiltrados.map((t) => (
              <tr key={t.id} className="text-center hover:bg-gray-700">
                <td className="p-2 border-b border-gray-700">{t.data}</td>
                <td className="p-2 border-b border-gray-700">{t.nome}</td>
                <td className="p-2 border-b border-gray-700">{t.sala}</td>
                <td className="p-2 border-b border-gray-700">${t.buyIn.toFixed(2)}</td>
                <td className="p-2 border-b border-gray-700">${t.premiacao.toFixed(2)}</td>
                <td className={`p-2 border-b border-gray-700 ${t.lucro >= 0 ? "text-green-400" : "text-red-400"}`}>
                  ${t.lucro.toFixed(2)}
                </td>
                <td className="p-2 border-b border-gray-700">
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={() => carregarParaEdicao(t)}
                      className="text-blue-400 hover:text-blue-200 font-bold"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => deletarTorneio(t.id)}
                      className="text-red-400 hover:text-red-200 font-bold"
                    >
                      Deletar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}