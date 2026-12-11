import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { PrimeNGModule } from '../prime-ng/prime-ng.module';
import { InvoicesComponent } from './invoices.component';

@NgModule({
  declarations: [InvoicesComponent],
  imports: [PrimeNGModule, TagModule, TooltipModule, RouterModule.forChild([{ path: '', component: InvoicesComponent }])]
})
export class InvoicesModule {}
