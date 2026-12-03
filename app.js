import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

// Substitui pelas tuas credenciais do Supabase
const SUPABASE_URL = 'https://zpiromrwcndrjsnqdfdy.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpwaXJvbXJ3Y25kcmpzbnFkZmR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUxMTUyNTQsImV4cCI6MjExMDY5MTI1NH0.TLqsOrwiw2Q20nmNUOK1MVHBbeXTDUUh3Z5LyXhp5uM<ANON_KEY>'
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Elementos da Interface
const form = document.getElementById('cargoForm')
const nomeCargoInput = document.getElementById('nomeCargo')
const empresaSelect = document.getElementById('empresaSelect')
const tabelaCargos = document.getElementById('tabelaCargos')
const msgErro = document.getElementById('msgErro')

// 1. CARREGAR SELECT DINÂMICO (Para atender ao requisito de selecionar a FK do banco)
async function carregarEmpresasParaSelect() {
    const { data, error } = await supabase.from('empresa').select('id, nome')
    
    if (error) {
        console.error('Erro ao buscar empresas:', error.message)
        empresaSelect.innerHTML = '<option value="">Erro ao carregar empresas</option>'
        return
    }

    empresaSelect.innerHTML = '<option value="">Selecione uma empresa...</option>'
    data.forEach(empresa => {
        const option = document.createElement('option')
        option.value = empresa.id
        option.textContent = empresa.nome
        empresaSelect.appendChild(option)
    })
}

// 2. READ: LISTAGEM COM JOIN (Atende ao requisito de exibir dados da tabela relacionada)
async function listarCargos() {
    const { data, error } = await supabase
        .from('cargo')
        .select(`
            id,
            nome_cargo,
            empresa:id_empresa (
                id,
                nome,
                cidade
            )
        `)

    if (error) {
        tabelaCargos.innerHTML = `<tr><td colspan="4">Erro ao carregar: ${error.message}</td></tr>`
        return
    }

    if (data.length === 0) {
        tabelaCargos.innerHTML = `<tr><td colspan="4">Nenhum registo encontrado.</td></tr>`
        return
    }

    tabelaCargos.innerHTML = ''
    data.forEach(item => {
        const tr = document.createElement('tr')
        tr.innerHTML = `
            <td>${item.id}</td>
            <td>${item.nome_cargo}</td>
            <td>${item.empresa ? item.empresa.nome : 'Sem empresa'} (${item.empresa ? item.empresa.cidade : ''})</td>
            <td><button onclick="window.removerCargo(${item.id})" style="background-color: #ff4d4d; width: auto; padding: 5px 10px;">Excluir</button></td>
        `
        tabelaCargos.appendChild(tr)
    })
}

// 3. CREATE: CADASTRO DE NOVO REGISTRO
form.addEventListener('submit', async (e) => {
    e.preventDefault()
    msgErro.textContent = ''

    const nome_cargo = nomeCargoInput.value
    const id_empresa = empresaSelect.value

    const { error } = await supabase
        .from('cargo')
        .insert([{ nome_cargo, id_empresa }])

    if (error) {
        // Tratamento de restrições (FK, NOT NULL, UNIQUE) sem quebrar a aplicação
        msgErro.textContent = `Erro ao cadastrar: ${error.message}`
        return
    }

    nomeCargoInput.value = ''
    empresaSelect.value = ''
    alert('Cargo cadastrado com sucesso!')
    listarCargos()
})

// 4. DELETE: REMOÇÃO COM TRATAMENTO DE RESTRIÇÃO (FK)
window.removerCargo = async function(id) {
    if (!confirm('Tens a certeza que pretendes excluir este cargo?')) return

    const { error } = await supabase
        .from('cargo')
        .delete()
        .eq('id', id)

    if (error) {
        if (error.code === '23503') {
            alert('Não é possível excluir este registo pois existem dependências associadas a ele.')
        } else {
            alert(`Erro ao excluir: ${error.message}`)
        }
        return
    }

    alert('Registo excluído com sucesso!')
    listarCargos()
}

// Inicializar carregando os dados ao abrir a página
carregarEmpresasParaSelect()
listarCargos()