import { Component, EnvironmentInjector, inject } from '@angular/core';
import { IonTabBar, IonTabs } from '@ionic/angular';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonTabs, IonTabBar],
})
export class TabsPage {
  public environmentInjector = inject(EnvironmentInjector);
}
