/* CONTAS A PAGAR */
function togglePaid(kind, id) {
  const list = kind === 'e' ? S.entries : S.expenses;
  const item = list.find(i => i.id === id);
  if (!item) return;
  item.paid = !item.paid;
  save();
  render();
}

function contas() {
  const raw = [
    ...S.entries.filter(e => !e.paid).map(e => ({ kind: 'e', id: e.id, due: e.due || '', desc: `Compra material: ${mname(e.mid)} (${e.supplier || '—'})`, v: entryTotal(e) })),
    ...S.expenses.filter(x => !x.paid).map(x => ({ kind: 'x', id: x.id, due: x.due || '', desc: `${expKind(x) === 'investimento' ? 'Investimento' : 'Gasto'} (${x.cat}): ${x.desc}`, v: Number(x.val) || 0 }))
  ].map(r => ({ ...r, st: dueStatus(r.due) }));

  const sorted = sortRows(raw, 'contas', {
    due: r => r.due || '9999-99-99',
    status: r => r.st.rank,
    desc: r => r.desc,
    v: r => r.v
  });

  const totalDue = sum(sorted, r => r.v);

  return `
    ${mobileSort('contas', [
      ['due:1', 'Vencimento (mais próximo)'],
      ['due:-1', 'Vencimento (mais distante)'],
      ['status:1', 'Situação (vencidas primeiro)'],
      ['v:-1', 'Valor (maior)'],
      ['desc:1', 'Descrição (A–Z)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Contas a pagar">
      <table>
        <thead>
          <tr>
            ${sortTh('contas', 'due', 'Vencimento')}
            ${sortTh('contas', 'status', 'Situação')}
            ${sortTh('contas', 'desc', 'Descrição')}
            ${sortTh('contas', 'v', 'Valor a pagar', 'r')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${sorted.map(r => `
            <tr>
              <td data-label="Vencimento">${dt(r.due)}</td>
              <td data-label="Situação"><span class="badge ${r.st.cls}">${r.st.label}</span></td>
              <td data-label="Descrição" class="card-title">${esc(r.desc)}</td>
              <td data-label="Valor a pagar" class="r"><b>${brl(r.v)}</b></td>
              <td class="act"><button class="s" onclick="togglePaid('${r.kind}','${r.id}')">Marcar pago</button></td>
            </tr>
          `).join('') || '<tr><td colspan="5" class="empty">Nenhuma conta a pagar em aberto.</td></tr>'}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3" class="tfoot-title">Total (${sorted.length} ${sorted.length === 1 ? 'conta' : 'contas'})</td>
              <td data-label="Valor total" class="r">${brl(totalDue)}</td>
              <td class="tfoot-spacer"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
