import { expect, test } from '@playwright/test';
import { apiAs, lastMonth, loginUi, randomCnpj } from './helpers';

/**
 * O teste mais importante: fecha o mês pela tela e espera a fatura chegar em "Enviada".
 * Entre o clique e o status final passa por outbox, Kafka, emissão da NFS-e (sandbox),
 * geração do PDF e envio do e-mail. Se qualquer peça quebrar, esse teste quebra.
 */
test('gestor fecha o mês de um cliente e a fatura chega em Enviada', async ({ page }) => {
  const { month, day } = lastMonth();
  const nome = `Cliente E2E ${Date.now()}`;

  // prepara os dados pela API: cliente, projeto com valor/hora, tarefa e horas do dev
  const gestor = await apiAs('gestor');
  const users = await (await gestor.get('/user')).json();
  const dev = users.find((u: any) => u.login === 'dev');
  const gestorId = users.find((u: any) => u.login === 'gestor').id;

  const cliente = await (await gestor.post('/clients', {
    data: { name: nome, razaoSocial: `${nome} Ltda`, cnpj: randomCnpj(), email: 'e2e@cliente.local', phone: '41999990000' }
  })).json();
  const projeto = await (await gestor.post('/project/add', {
    data: {
      name: `Projeto ${nome}`, description: 'e2e', hours: 10, status: 'EM_ANDAMENTO', managerId: gestorId,
      clientId: cliente.id, teamMemberIds: [dev.id], startDate: day(1), deadline: '2099-12-31', hourlyRate: 200
    }
  })).json();
  const tarefa = await (await gestor.post('/task/add', {
    data: {
      name: 'Tarefa e2e', description: 'e2e', estimatedHours: 8, status: 'EM_ANDAMENTO', priority: 'MEDIA',
      projectId: projeto.id, assignedUserIds: [dev.id], startDate: day(1), deadline: '2099-12-31'
    }
  })).json();
  const devApi = await apiAs('dev');
  let horas = 0;
  // a API recusa horário sobreposto (422), então procura uma noite livre no mês;
  // sem isso o teste quebrava na segunda execução contra o mesmo banco
  let status = 0;
  for (let d = 1; d <= 28 && status !== 201; d++) {
    for (const [inicio, fim] of [['19:00', '21:30'], ['06:00', '08:30']]) {
      if (status === 201) break;
      const res = await devApi.post('/time-entries/add', {
        data: { taskId: tarefa.id, description: 'e2e', entryDate: day(d), startTime: inicio, endTime: fim }
      });
      status = res.status();
      if (status === 201) horas = (await res.json()).totalHours;
    }
  }
  expect(status).toBe(201);

  // agora pela tela
  await loginUi(page, 'gestor');
  await page.goto('/invoices');
  await page.getByTestId('abrir-fechamento').click();
  await page.getByTestId('fechamento-cliente').click();
  await page.getByRole('option', { name: nome }).click();
  await page.locator('#f-mes').fill(month);
  await page.locator('#f-mes').dispatchEvent('change');

  const previa = page.getByTestId('previa');
  await expect(previa).toContainText(`Projeto ${nome}`);
  const valor = (horas * 200).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  await expect(previa).toContainText(`R$ ${valor}`); // horas x R$ 200

  await page.getByTestId('confirmar-fechamento').click();
  await expect(page.getByText(/Fatura \d+ fechada/)).toBeVisible();

  const linha = page.getByRole('row', { name: new RegExp(nome) });
  await expect(linha.locator('[data-status="ENVIADA"]')).toBeVisible({ timeout: 45_000 });
  await expect(linha).not.toContainText('—'); // número da NFS-e preenchido
});

test('admin vê o fechamento na auditoria do painel', async ({ page }) => {
  await loginUi(page, 'admin');
  await page.goto('/admin');
  await expect(page.getByTestId('metricas')).toContainText('Usuários ativos');
  await expect(page.getByTestId('auditoria')).toContainText('FATURA_FECHADA');
});
