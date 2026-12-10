import { Component, OnInit } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { problemMessage } from '../shared/problem';
import { Client } from './client.model';
import { ClientsService } from './clients.service';

@Component({
  selector: 'app-clients',
  templateUrl: './clients.component.html',
  styleUrls: ['./clients.component.scss'],
  providers: [MessageService, ConfirmationService]
})
export class ClientsComponent implements OnInit {
  clients: Client[] = [];
  form: Client = this.empty();
  dialogVisible = false;
  saving = false;

  constructor(
    private service: ClientsService,
    private messages: MessageService,
    private confirmation: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service.list().subscribe(clients => (this.clients = clients));
  }

  openNew(): void {
    this.form = this.empty();
    this.dialogVisible = true;
  }

  edit(client: Client): void {
    this.form = { ...client };
    this.dialogVisible = true;
  }

  save(): void {
    this.saving = true;
    const request = this.form.id ? this.service.update(this.form) : this.service.create(this.form);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.dialogVisible = false;
        this.messages.add({ severity: 'success', summary: 'Cliente salvo' });
        this.load();
      },
      error: err => {
        this.saving = false;
        this.messages.add({ severity: 'error', summary: 'Não deu para salvar', detail: problemMessage(err) });
      }
    });
  }

  remove(client: Client): void {
    this.confirmation.confirm({
      message: `Remover ${client.name}?`,
      accept: () =>
        this.service.remove(client.id!).subscribe({
          next: () => this.load(),
          error: err => this.messages.add({ severity: 'warn', summary: 'Não removido', detail: problemMessage(err) })
        })
    });
  }

  documento(c: Client): string {
    return c.cnpj ? `CNPJ ${c.cnpj}` : c.cpf ? `CPF ${c.cpf}` : '-';
  }

  private empty(): Client {
    return { name: '', razaoSocial: '', cnpj: '', cpf: '', email: '', phone: '', address: '' };
  }
}
