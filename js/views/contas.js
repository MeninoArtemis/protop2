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
    ...S.expenses.filter(x => !x.paid).map(x => ({ kind: 'x', id: x.id, due: x.due || '', desc: `Gasto (${x.cat}): ${x.desc}`, v: Number(x.val) || 0 }))
  ].map(r => ({ ...r, st: dueStatus(r.due) }));

  const sorted = sortRows(raw, 'contas', {
    due: r => r.due || '9999-99-99',
    status: r => r.st.rank,
    desc: r => r.desc,
    v: r => r.v
  });

  const totalDue = sum(sorted, r => r.v);

  return `
    <div class="card tw" tabindex="0" role="region" aria-label="Contas a pagar">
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
              <td>${dt(r.due)}</td>
              <td><span class="badge ${r.st.cls}">${r.st.label}</span></td>
              <td>${esc(r.desc)}</td>
              <td class="r"><b>${brl(r.v)}</b></td>
              <td class="act"><button class="s" onclick="togglePaid('${r.kind}','${r.id}')">Marcar pago</button></td>
            </tr>
          `).join('') || '<tr><td colspan="5" class="empty">Nenhuma conta a pagar em aberto.</td></tr>'}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3">Total (${sorted.length} ${sorted.length === 1 ? 'conta' : 'contas'})</td>
              <td class="r">${brl(totalDue)}</td>
              <td></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
