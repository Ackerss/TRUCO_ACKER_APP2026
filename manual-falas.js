/* Truco Acker · Roteiro da narração do manual (voz Francisca, MP3 em audio/manual/<chave>.mp3).
   Ao mudar um texto aqui, gere o MP3 de novo com audio/manual/gerar_falas_manual.py. */
self.FALAS = {
    // Capítulo 1 · Resumo em 1 minuto
    resumo_1: 'Capítulo um: resumo em um minuto. O truco é jogado em quatro pessoas, duas contra duas. O seu parceiro senta na sua frente, e os adversários ficam dos lados.',
    resumo_2: 'Cada um recebe três cartas. Depois, uma carta é virada na mesa: o vira. Ele mostra quais são as cartas mais fortes desta mão, as manilhas.',
    resumo_3: 'Cada um joga uma carta por vez. A carta mais forte ganha o tombo. Quem ganhar dois dos três tombos ganha a mão.',
    resumo_4: 'Ganhou a mão: mais um ponto. Pedindo truco, a mão vale mais. A primeira equipe a fazer doze pontos ganha a partida. Agora, veja cada parte com calma nos próximos capítulos.',
    glossario: 'Palavras do truco. Partida: o jogo inteiro, até doze pontos; uma partida tem várias mãos. Mão: é uma rodada; cada jogador recebe três cartas. Tombo: cada uma das três jogadas da mão; quem fizer dois tombos leva a mão. Monte: o maço de cartas; cortar é dividir o monte em dois antes de dar as cartas. Naipes: os quatro desenhos das cartas; na mesa, a gente fala paus, que é o porrete; copa, a taça; espada; e ouro, a moeda. Figuras: o Valete, o Cavalo e o Rei; cada figura segura o desenho do seu naipe. Vira: a carta virada na mesa, que mostra as manilhas. Manilha: as quatro cartas logo acima do vira, as mais fortes da mão. Zap: a manilha de Paus, a carta mais forte de todas. Espadilha: a manilha de Espadas. Mole: a manilha de Ouros; tenho mole quer dizer tenho a manilha de Ouros. Empachar: empatar. Matar: jogar uma carta maior que a do adversário. Truco, seis, nove e doze: pedidos para a mão valer mais. Correr: desistir da mão. Facão: blefe, pedir truco sem ter carta boa. Embaralhador: quem embaralha e dá as cartas. Mão de onze: quando uma equipe chega a onze pontos e decide se joga. Escurinha e escurona: jeitos de jogar no escuro, quando empata em onze a onze. E o botão menos um, no placar, tira um ponto se você marcou errado.',

    // Capítulo 2 · O baralho e o objetivo
    baralho_1: 'Capítulo dois: o baralho e o objetivo. O truco usa o baralho espanhol, com quarenta cartas. Veja o leque abrindo na mesa.',
    baralho_2: 'São quatro naipes, cada um com seu desenho: Paus é o porrete; Copas é a taça; Espadas é a espada; e Ouros é a moeda de ouro. Na mesa, a gente fala: paus, copa, espada e ouro.',
    baralho_3: 'Cada naipe tem dez cartas: do um ao sete, e as figuras: o dez é o Valete, o onze é o Cavalo e o doze é o Rei. Toda figura segura o desenho do seu naipe: este Rei segura a taça, então é o Rei de Copas.',
    baralho_4: 'O oito e o nove não existem neste baralho, nem os curingas. Ganha a partida a equipe que fizer doze pontos primeiro.',
    baralho_x: 'Escolha um naipe para ver as dez cartas. Toque numa carta para ver de perto.',

    // Capítulo 3 · A força das cartas
    forca_1: 'Capítulo três: a força das cartas. Fora as manilhas, que você vai ver no próximo capítulo, a força das cartas nunca muda. Da mais forte para a mais fraca: três, dois, ás, rei, cavalo, valete, sete, seis, cinco e quatro.',
    forca_2: 'Por exemplo: três de Ouros contra o Rei de Copas. O três é mais forte, então o três ganha.',
    forca_3: 'Nas cartas normais, o naipe não importa. Dois de Copas contra dois de Espadas é empate. No truco, isso se chama empachar.',
    forca_x: 'Qual carta é mais forte? Toque nela.',

    // Capítulo 4 · O vira e as manilhas
    manilhas_1: 'Capítulo quatro: o vira e as manilhas. Depois de dar as cartas, uma carta é virada na mesa. Essa é o vira. Aqui, o vira é o cinco de Copas.',
    manilhas_2: 'As manilhas são as cartas logo acima do vira. Vira cinco, as manilhas são os seis. São as quatro cartas mais fortes desta mão.',
    manilhas_3: 'Se o vira for sete, as manilhas são os dez, os Valetes, porque o oito e o nove não existem.',
    manilhas_4: 'Se o vira for o doze, o Rei, as manilhas são os ases. E se o vira for três, as manilhas são os quatro: depois da carta mais forte, a fila recomeça.',
    manilhas_x: 'Escolha o vira e veja quais são as manilhas.',
    vira_1: 'Vira ás. As manilhas são os dois.',
    vira_2: 'Vira dois. As manilhas são os três.',
    vira_3: 'Vira três. As manilhas são os quatro.',
    vira_4: 'Vira quatro. As manilhas são os cinco.',
    vira_5: 'Vira cinco. As manilhas são os seis.',
    vira_6: 'Vira seis. As manilhas são os setes.',
    vira_7: 'Vira sete. As manilhas são os Valetes, os dez.',
    vira_10: 'Vira Valete. As manilhas são os Cavalos, os onze.',
    vira_11: 'Vira Cavalo. As manilhas são os Reis, os doze.',
    vira_12: 'Vira Rei. As manilhas são os ases.',

    // Capítulo 5 · Qual manilha ganha?
    naipes_1: 'Capítulo cinco: qual manilha ganha? Com vira quatro, as manilhas são os cincos. Entre elas, quem manda é o naipe: primeiro o Zap, de Paus; depois Copas; depois a Espadilha, de Espadas; e por último Ouros. A manilha de Ouros também se chama mole: quem diz tenho mole, tem a manilha de Ouros.',
    naipes_2: 'Manilha nunca empacha. Cinco de Copas contra cinco de Ouros: Copas ganha, porque o naipe é mais forte.',
    naipes_3: 'Até a manilha mais fraca, a de Ouros, ganha de qualquer carta normal. Inclusive do três.',
    naipes_x: 'Olhe o vira, descubra as manilhas, e toque na carta que ganha.',

    // Capítulo 6 · A mão e os tombos
    mao_1: 'Capítulo seis: a mão e os tombos. Nesta mão, quem embaralha é o jogador da sua esquerda. Depois, o seu parceiro, que está na sua frente, corta o monte, olha uma carta do corte e passa para você. Ela já é a sua primeira carta.',
    mao_2: 'Todos ficam com três cartas. Você já tem a carta do corte, então recebe só mais duas. A distribuição começa por você, que está à direita de quem embaralhou. Por isso, você também joga primeiro.',
    mao_3: 'Agora vira-se o vira: quatro de Paus. Então as manilhas são os cincos. Você tem o cinco de Ouros: uma manilha!',
    mao_4: 'Primeiro tombo. Cada um joga uma carta, e a vez passa para o jogador à sua direita. A carta mais forte ganha. O seu três é a maior: nós ganhamos o primeiro tombo.',
    mao_5: 'Segundo tombo. Quem ganhou começa. O dois de Copas deles ganha do Rei e do Cavalo: eles ganham o segundo tombo.',
    mao_6: 'O terceiro tombo decide. A sua manilha, o cinco de Ouros, ganha até do ás. Nós fizemos dois tombos de três: mais um ponto!',

    // Capítulo 7 · Empachou! E agora?
    empate_1: 'Capítulo sete: empachou, e agora? Empachar é empatar: a carta mais alta de cada equipe tem o mesmo número, por exemplo, dois contra dois. Com manilha, isso nunca acontece.',
    empate_2: 'Se empachou o primeiro tombo, ninguém ganhou ainda. Quem ganhar o segundo tombo leva a mão inteira. E se o segundo também empachar, o terceiro decide.',
    empate_3: 'Se empachou o segundo ou o terceiro tombo, quem ganhou o primeiro tombo leva a mão.',
    empate_4: 'Se os três tombos empataram, ninguém ganha ponto. A mão é anulada, e o baralho passa para o próximo.',
    empate_q1: 'O primeiro tombo empachou. Eles ganharam o segundo. Quem leva a mão?',
    empate_q2: 'Nós ganhamos o primeiro tombo. O segundo empachou. Quem leva?',
    empate_q3: 'O vira é quatro. Nós jogamos o cinco de Copas. Eles, o cinco de Ouros. Empacha?',
    empate_q4: 'Os três tombos empataram. Quantos pontos?',

    // Capítulo 8 · Truco, Seis, Nove e Doze
    truco_1: 'Capítulo oito: truco, seis, nove e doze. Uma mão normal vale um ponto. Qualquer um pode pedir truco, mesmo fora da sua vez. Se aceitarem, a mão passa a valer três.',
    truco_2: 'Eles têm três escolhas: aceitar, e a mão vale três; correr, e você ganha um ponto; ou aumentar: Seis! Os três pontos já valem, e agora a sua equipe decide: corre e entrega os três, ou aceita os seis.',
    truco_3: 'A sua equipe pode aumentar de novo: Nove!',
    truco_4: 'E eles respondem com Doze! É o máximo: a mão vale doze, ou seja, decide a partida.',
    truco_5: 'Se alguém corre, quem pediu leva o que a mão já valia antes do pedido. Correu do truco: um ponto. Do seis: três. Do nove: seis. Do doze: nove.',
    truco_sim: 'Simulação: a mão vale um. Quem pede truco?',
    truco_pedido: 'Pediram! E agora, a outra equipe aceita, corre ou aumenta?',
    truco_aceito: 'Aceitaram. Quem vencer a mão marca o valor que está valendo.',
    truco_correu: 'Correram. Quem pediu ganha o que a mão valia antes do pedido.',

    // Capítulo 9 · Truco empachado
    empachado_1: 'Capítulo nove: cuidado com o truco empachado. Os outros três já jogaram. A maior carta da mesa é o dois de Ouros, deles. Você é o último a jogar, e já vê tudo.',
    empachado_2: 'Vendo as cartas, você pede truco, e eles aceitam. A mão vale três. Agora você tem que matar: jogar uma carta maior que o dois.',
    empachado_3: 'Você joga o dois de Copas: empachou! Como pediu truco já vendo a mesa, a sua equipe perde a mão na hora, e os três pontos vão para eles.',
    empachado_4: 'Se eles corressem, você ganharia um ponto sem mostrar a sua carta, mesmo sendo facão. E se o truco foi pedido antes de ver as cartas da mesa, o empache segue a regra normal.',
    empachado_5: 'Então, pediu truco vendo a mesa? Tenha como matar. A manilha nunca empacha, porque o naipe decide. Por isso ela é segura.',

    // Capítulo 10 · Mão de 11
    onze_1: 'Capítulo dez: mão de onze. A sua equipe chegou a onze pontos. Começa a mão de onze.',
    onze_2: 'As cartas são dadas normalmente. Por enquanto, cada um vê só as suas.',
    onze_3: 'Na mão de onze, as duas duplas olham as cartas do parceiro. Você vê as do seu parceiro, e eles veem as deles.',
    onze_4: 'Só quem tem onze decide. Se aceitar, a mão vale três, e ninguém pode pedir truco. Se correr, os adversários ganham um ponto. Experimente logo abaixo.',
    onze_aceitar: 'Aceitamos! A mão vale três pontos, e ninguém pode pedir truco. Se nós vencermos, a partida acaba.',
    onze_correr: 'Corremos. Eles ganham um ponto, sem ninguém jogar as cartas.',

    // Capítulo 11 · Escurinha e Escurona
    escura_1: 'Capítulo onze: onze a onze, escurinha e escurona. Empatou em onze a onze: ninguém mais pode pedir truco. Combinem: escurinha ou escurona.',
    escura_2: 'Na escurinha, as cartas ficam viradas para baixo. Só o jogador da vez olha as próprias cartas, sem mostrar nem falar.',
    escura_3: 'Sua vez: você olha as suas três cartas, escolhe e joga. Depois, elas voltam a ficar escondidas.',
    escura_4: 'Agora é a vez do jogador da direita. Só ele olha as cartas dele, e joga.',
    escura_5: 'Na escurona, ninguém olha nada! Cada um escolhe uma carta na sorte. Quem ganhar os tombos leva. Experimente logo abaixo.',
    escura_x: 'Escolha uma carta, no escuro.',
    sorte: 'Sorte! A sua carta ganhou o tombo.',
    azar: 'Azar! A carta deles ganhou este tombo.',
    empachou: 'Empachou! Na mesa, quem ganhar o próximo tombo leva.',

    // Capítulo 12 · Marcando no placar do app
    app_1: 'Capítulo doze: marcando no placar do app. O app só marca os pontos; o jogo é na mesa. Ganhou a mão sem truco? Toque mais um na equipe que venceu.',
    app_2: 'Correram do truco? Também é mais um, para quem pediu.',
    app_3: 'Truco aceito, ou correram do seis: mais três para quem venceu.',
    app_4: 'Seis aceito: mais seis. Nove aceito: mais nove. Doze aceito: mais doze. Correu de um aumento? Use o valor de antes.',
    app_5: 'Na mão de onze, o app pergunta: aceitar ou correr. Aceitando, só aparece o botão mais três.',
    app_6: 'Em onze a onze, só aparece o mais um: quem vencer a mão ganha a partida. Errou alguma coisa? Use desfazer, ou corrigir placar.',
    app_q1: 'Pediram truco, os outros aceitaram, e a sua equipe venceu. Qual botão?',
    app_q2: 'Você pediu truco, e eles correram. Qual botão?',
    app_q3: 'Eles pediram seis, e vocês correram. Qual botão?',
    app_q4: 'Pediram nove, aceitaram, e vocês venceram. Qual botão?',
    app_q5: 'Mão normal, ninguém pediu nada, e vocês venceram. Qual botão?',
    app_q6: 'Pediram doze, e o outro lado correu. Qual botão?',
    app_q7: 'Mão de onze aceita, e vocês venceram. Qual botão?',
    app_q8: 'Você pediu truco vendo a mesa, eles aceitaram, e empachou. Qual botão?',

    // Respostas gerais
    acertou: 'Acertou!',
    errou: 'Não foi dessa vez. Veja a resposta certa.',
    fim: 'Parabéns! Você terminou o manual. Agora é só jogar e marcar os pontos no Truco Acker.',
};
