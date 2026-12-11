import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PrimeNGModule } from '../prime-ng/prime-ng.module';
import { ClientsComponent } from './clients.component';

@NgModule({
  declarations: [ClientsComponent],
  imports: [PrimeNGModule, RouterModule.forChild([{ path: '', component: ClientsComponent }])]
})
export class ClientsModule {}
