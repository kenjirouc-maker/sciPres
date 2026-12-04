# desert cabinets + bank vault chests open the same storage window as barn barrels / cave chests
edit('cabinet-ui',
     "showStructureModal('CABINET',`${cab.count}x ${itemData[cab.item]?.title||cab.item}`,'TAKE ITEMS',()=>takeCabinet(state,cab));",
     "if(window.SFCE&&SFCE.openStorage)SFCE.openStorage('CABINET',[{id:cab.item,count:cab.count,take:()=>takeCabinet(state,cab),done:()=>!!cab.taken}]);else showStructureModal('CABINET',`${cab.count}x ${itemData[cab.item]?.title||cab.item}`,'TAKE ITEMS',()=>takeCabinet(state,cab));")
edit('vault-ui',
     "showStructureModal('BANK VAULT',`${ch.count}x ${itemData[ch.item]?.title||ch.item}`,'TAKE STACK',()=>takeBankChest(ch));",
     "if(window.SFCE&&SFCE.openStorage)SFCE.openStorage('BANK VAULT',[{id:ch.item,count:ch.count,take:()=>takeBankChest(ch),done:()=>!!ch.taken}]);else showStructureModal('BANK VAULT',`${ch.count}x ${itemData[ch.item]?.title||ch.item}`,'TAKE STACK',()=>takeBankChest(ch));")
edit('cabinet-six-slot',
     "function renderCabinet(){\n    const root=cabinetOverlay(),host=root.querySelector('#sf-cabinet-shelves');if(!openedCabinet)return;",
     "function renderCabinet(){\n    if(window.SFCE&&SFCE.openCabinet&&openedCabinet&&SFCE.openCabinet(openedCabinet,ensureCabinetSlots))return;\n    const root=cabinetOverlay(),host=root.querySelector('#sf-cabinet-shelves');if(!openedCabinet)return;")
