import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { TabViewModule } from 'primeng/tabview';
import { PrimeNGModule } from '../prime-ng/prime-ng.module';
import { AdminComponent } from './admin.component';

@NgModule({
  declarations: [AdminComponent],
  imports: [PrimeNGModule, ChartModule, TabViewModule, RouterModule.forChild([{ path: '', component: AdminComponent }])]
})
export class AdminModule {}
