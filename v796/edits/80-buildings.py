edit('building-art',
     "function drawBuildingExterior(s){\n    if(!s||!ctx)return;",
     "function drawBuildingExterior(s){\n    if(!s||!ctx)return;\n    if(window.SFCE&&SFCE.drawBuilding&&SFCE.drawBuilding(ctx,s))return;")
