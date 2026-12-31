// Conteúdo escrito à mão dos jogos Camelôs, Bico Calado, Contrabando e Varal.
(function (g) {
  const PF = (g.PF = g.PF || {});
  const lista = (texto) => texto.split('|').map((x) => x.trim()).filter(Boolean);

  // Camelôs: "a × b", um tema por bloco. Até 16 letras cada; nada de palavra em comum no par.
  const PARES = {
    animais: `Cachorro × Lobo | Leão × Tigre | Elefante × Rinoceronte | Girafa × Avestruz | Zebra × Cavalo
      | Gorila × Chimpanzé | Canguru × Coelho | Coala × Bicho-preguiça | Tatu × Tartaruga | Capivara × Castor
      | Camelo × Lhama | Porco × Javali | Galinha × Peru | Pato × Cisne | Rato × Hamster | Morcego × Coruja
      | Águia × Urubu | Arara × Tucano | Beija-flor × Borboleta | Pombo × Gaivota | Pinguim × Foca
      | Jacaré × Lagartixa | Cobra × Minhoca | Tubarão × Golfinho | Polvo × Lula | Caranguejo × Lagosta
      | Abelha × Mosquito | Barata × Besouro | Aranha × Escorpião | Ovelha × Cabra | Vaca × Búfalo
      | Onça-pintada × Guepardo | Panda × Urso-polar | Gambá × Guaxinim | Baleia × Peixe-boi | Grilo × Cigarra
      | Vaga-lume × Joaninha | Formiga × Cupim | Sapo × Camaleão | Papagaio × Calopsita | Piranha × Baiacu
      | Caracol × Lesma | Cavalo-marinho × Estrela-do-mar | Água-viva × Arraia | Pulga × Carrapato | Tamanduá × Anta
      | Flamingo × Garça`,
    brasil: `Saci × Curupira | Cuca × Bruxa | Lobisomem × Vampiro | Bicho-papão × Homem do saco | Carnaval × Festa junina
      | Frevo × Capoeira | Caminhão do gás × Carro do ovo | Bingo × Rifa | Gambiarra × Puxadinho | Canga × Esteira
      | Mega-Sena × Raspadinha | Orelhão × Caixa de correio | Pix × Boleto | Marmita × Prato feito
      | Feira livre × Camelódromo | Novela × Telejornal | Fusca × Kombi | Jangada × Canoa | Pipa × Balão
      | Pião × Ioiô | Amarelinha × Pular corda | Pique-esconde × Pega-pega | Simpatia × Promessa
      | Benzedeira × Cartomante | Cristo Redentor × Pão de Açúcar | Trio elétrico × Carro alegórico
      | Amigo secreto × Ceia de Natal | Pau de sebo × Cabo de guerra | Boitatá × Mula sem cabeça
      | Iara × Boto-cor-de-rosa | Correio elegante × Barraca do beijo | Figa × Pé de coelho | Vaquinha × Mutirão
      | Fila × Engarrafamento | Urna eletrônica × Maquininha | Chapéu de couro × Cocar | Berimbau × Pandeiro
      | Acarajé × Pão de queijo | Feijoada × Churrasco | Chimarrão × Café coado | Rapadura × Goiabada
      | Quadrilha × Escola de samba | Rodeio × Vaquejada | Boneco de Olinda × Bumba meu boi | RG × CPF
      | Real × Dólar | Santos Dumont × Dom Pedro I`,
    casa: `Geladeira × Freezer | Fogão × Micro-ondas | Liquidificador × Batedeira | Frigideira × Panela
      | Abridor de latas × Saca-rolhas | Ralador × Peneira | Faca × Tesoura | Garfo × Colher | Copo × Xícara
      | Esponja × Palha de aço | Sofá × Poltrona | Cortina × Persiana | Ventilador × Ar-condicionado
      | Abajur × Lustre | Vela × Lanterna | Espelho × Porta-retrato | Cama × Rede | Travesseiro × Almofada
      | Chinelo × Pantufa | Chuveiro × Banheira | Escova de dentes × Fio dental | Sabonete × Xampu
      | Secador × Chapinha | Vassoura × Rodo | Martelo × Furadeira | Chave × Cadeado | Tomada × Interruptor
      | Mangueira × Regador | Cobertor × Lençol | Toalha × Roupão | Beliche × Berço | Guarda-roupa × Cômoda
      | Cabide × Pregador | Balde × Bacia | Máquina de lavar × Tanque | Ferro de passar × Torradeira
      | Air fryer × Forno | Cafeteira × Chaleira | Lixeira × Cesto de roupa | Tapete × Pano de chão
      | Campainha × Interfone | Relógio × Calendário | Controle remoto × Celular | Televisão × Computador
      | Prato × Bandeja | Garrafa térmica × Jarra | Papel higiênico × Guardanapo | Janela × Porta
      | Fita adesiva × Cola | Prego × Parafuso | Agulha × Alfinete | Churrasqueira × Lareira`,
    comida: `Pizza × Esfiha | Lasanha × Escondidinho | Linguiça × Salsicha | Omelete × Ovo frito
      | Hambúrguer × Cachorro-quente | Coxinha × Risole | Pastel × Empada | Pipoca × Amendoim | Manteiga × Requeijão
      | Ketchup × Mostarda | Cebola × Alho | Maçã × Pera | Morango × Cereja | Melancia × Melão | Abacate × Mamão
      | Uva × Jabuticaba | Laranja × Limão | Brócolis × Couve-flor | Cenoura × Beterraba | Brigadeiro × Beijinho
      | Pudim × Gelatina | Sorvete × Picolé | Paçoca × Pé de moleque | Panqueca × Tapioca | Chiclete × Pirulito
      | Panetone × Rabanada | Café × Chá | Água de coco × Caldo de cana | Sardinha × Atum | Arroz × Feijão
      | Macarrão × Miojo | Feijoada × Moqueca | Kibe × Croquete | Queijo × Presunto | Doce de leite × Goiabada
      | Bolo × Torta | Churros × Sonho | Pão francês × Torrada | Abacaxi × Maracujá | Manga × Pêssego
      | Milho × Ervilha | Alface × Repolho | Tomate × Pimentão | Batata × Mandioca | Pepino × Abobrinha
      | Pamonha × Canjica | Sushi × Temaki | Picanha × Costela | Bacalhau × Salmão | Refrigerante × Suco
      | Sopa × Mingau | Farofa × Cuscuz | Suspiro × Algodão-doce | Sal × Açúcar | Mel × Geleia
      | Chocolate quente × Cappuccino`,
    desenhos: `Homem-Aranha × Batman | Superman × Capitão América | Hulk × Shrek | Mulher-Maravilha × Viúva Negra
      | Flash × Papa-Léguas | Mickey × Pernalonga | Minnie × Margarida | Pato Donald × Zé Carioca
      | Pateta × Scooby-Doo | Tio Patinhas × Seu Sirigueijo | Piu-Piu × Pica-Pau | Bob Esponja × Patrick Estrela
      | Homer Simpson × Fred Flintstone | Mônica × Magali | Cebolinha × Cascão | Peppa Pig × Bluey | Goku × Naruto
      | Pikachu × Stitch | Woody × Buzz Lightyear | Nemo × Dory | Simba × Bambi | Elsa × Rapunzel | Ariel × Moana
      | Cinderela × Branca de Neve | Aladdin × Peter Pan | Pinóquio × Olaf | Minions × Smurfs | Garfield × Frajola
      | Zé Colmeia × Ursinho Pooh | Thor × Aquaman | Homem de Ferro × Doutor Estranho | Wolverine × Deadpool
      | Jetsons × Flintstones | Sailor Moon × She-Ra | Dora × Masha | Patrulha Canina × 101 Dálmatas
      | Mulan × Pocahontas | Burro do Shrek × Gato de Botas | McQueen × Speed Racer | Timão × Pumba
      | Gru × Megamente | Kung Fu Panda × Tartarugas Ninja | Era do Gelo × Madagascar | Snoopy × Bidu
      | Frozen × Encanto | Malévola × Cruella | Sininho × Fada Madrinha | Tom × Coiote`,
    esportes: `Vôlei × Queimada | Basquete × Handebol | Tênis × Pingue-pongue | Judô × Caratê | Boxe × MMA
      | Esgrima × Arco e flecha | Maratona × Caminhada | Skate × Patins | Surfe × Vela | Fórmula 1 × Kart
      | Escalada × Rapel | Paraquedas × Asa-delta | Golfe × Sinuca | Boliche × Bocha | Xadrez × Damas
      | Musculação × Crossfit | Ioga × Pilates | Ginástica × Balé | Pódio × Troféu | Apito × Cronômetro
      | Mike Tyson × Popó | Esqui × Snowboard | Bicicleta × Patinete | Quimono × Roupão
      | Corrida de saco × Ovo na colher | Recreio × Educação física | Salto ornamental × Nado artístico
      | Peteca × Frescobol | Futebol × Rúgbi | Beisebol × Taco | Natação × Polo aquático
      | Salto com vara × Trampolim | Dardo × Disco | Remo × Canoagem | Ciclismo × Motocross | Hipismo × Rodeio
      | Jiu-jítsu × Sumô | Capoeira × Kung fu | Pular corda × Bambolê | Cabo de guerra × Queda de braço
      | Medalha × Cinturão | Olimpíadas × Copa do Mundo | Treinador × Árbitro | Touca × Capacete | Joelheira × Luva
      | Abdominal × Flexão | Alongamento × Aquecimento | Ayrton Senna × Lewis Hamilton | Usain Bolt × Michael Phelps
      | Rayssa Leal × Gabriel Medina | Quadra × Tatame`,
    filmes: `Titanic × Náufrago | Harry Potter × Crepúsculo | Matrix × Avatar | Star Wars × E.T.
      | Jurassic Park × King Kong | Tubarão × Anaconda | Indiana Jones × Tarzan | Rocky × Karatê Kid
      | Rambo × Exterminador | Tropa de Elite × Cidade de Deus | O Máskara × Coringa | Barbie × Legalmente Loira
      | Grease × Dirty Dancing | Mary Poppins × A Noviça Rebelde | O Exorcista × It: A Coisa | Chucky × Annabelle
      | Stuart Little × Ratatouille | Chaves × Chapolin | Sai de Baixo × A Grande Família
      | Avenida Brasil × Vale Tudo | Carrossel × Chiquititas | Maria do Bairro × A Usurpadora
      | Caça-Fantasmas × Homens de Preto | Drácula × Frankenstein | Zorro × Robin Hood | Mr. Bean × Charlie Chaplin
      | Show do Milhão × Roda a Roda | Big Brother × A Fazenda | Sherlock Holmes × James Bond
      | Ghost × O Sexto Sentido | Pânico × Invocação do Mal | La La Land × O Rei do Show | O Mágico de Oz × Nárnia
      | Marley e Eu × Beethoven | Friends × Os Normais | La Casa de Papel × Prison Break | Round 6 × Jogos Vorazes
      | The Walking Dead × Resident Evil | Dr. House × Grey's Anatomy | Wandinha × Matilda | The Crown × Bridgerton
      | Pantanal × O Rei do Gado | Rebelde × Malhação | Os Trapalhões × Os Três Patetas
      | Os Farofeiros × Vai que Cola | Oscar × Tapete vermelho | Trailer × Sinopse | Vilão × Mocinho
      | Legenda × Dublagem | Terror × Suspense | Dublê × Figurante | Diretor × Roteirista | Série × Novela
      | Sessão da Tarde × Tela Quente`,
    futebol: `Pelé × Maradona | Messi × Neymar | Ronaldo × Romário | Marta × Formiga | Taffarel × Rogério Ceni
      | Flamengo × Corinthians | Vasco × Botafogo | Grêmio × Internacional | Cruzeiro × Atlético Mineiro
      | Palmeiras × São Paulo | Libertadores × Brasileirão | Pênalti × Escanteio | Impedimento × Mão na bola
      | Gol contra × Frango | Carrinho × Rasteira | Goleiro × Zagueiro | Gandula × Bandeirinha | Juiz × Técnico
      | Narrador × Comentarista | Chuteira × Caneleira | Gramado × Arquibancada | Pebolim × Futebol de botão
      | Pelada × Futsal | Empate × Derrota | Prorrogação × Acréscimos | Hino × Grito de torcida
      | Taça × Faixa de campeão | VAR × Replay | Santos × Fluminense | Real Madrid × Barcelona
      | Boca Juniors × River Plate | Trave × Rede | Caneta × Chapéu | Gol de bicicleta × Voleio
      | Embaixadinha × Drible | Passe × Cruzamento | Escalação × Convocação | Capitão × Artilheiro
      | Volante × Lateral | Vestiário × Concentração | Goleada × Virada | Rebaixamento × Eliminação
      | Maracanã × Morumbi | Cafu × Roberto Carlos | Zico × Sócrates | Zidane × Beckham | Mbappé × Haaland
      | Kaká × Rivaldo | Felipão × Zagallo | Olheiro × Empresário | Clássico × Final`,
    games: `Mario × Sonic | Tetris × Candy Crush | Pac-Man × Bomberman | Angry Birds × Fruit Ninja | Minecraft × Roblox
      | Free Fire × Fortnite | GTA × Need for Speed | Street Fighter × Mortal Kombat | The Sims × Colheita Feliz
      | Jogo da cobrinha × Campo minado | Paciência × Buraco | PlayStation × Xbox | Atari × Super Nintendo
      | Mouse × Teclado | Fliperama × Lan house | Tamagotchi × Game Boy | Guitar Hero × Just Dance
      | Jogo da velha × Forca | Detetive × Imagem e Ação | War × Batalha naval | Uno × Truco
      | Jogo da memória × Dominó | Stop × Palavra cruzada | Dado × Roleta | Resta um × Cubo mágico
      | Pause × Game over | Pega-varetas × Cai-não-cai | Quebra-cabeça × Lego | Luigi × Yoshi | Donkey Kong × Crash
      | Princesa Peach × Zelda | FIFA × PES | Mario Kart × Gran Turismo | PUBG × Call of Duty
      | Counter-Strike × Valorant | Among Us × Fall Guys | Pokémon × Digimon | Subway Surfers × Temple Run
      | Flappy Bird × Dino do Chrome | Habbo × Club Penguin | God of War × Assassin's Creed | Controle × Volante
      | Cartucho × Memory card | Headset × Óculos VR | Chefão × Fase final | Vida extra × Moeda | Noob × Hacker
      | Bug × Lag | Skin × Passe de batalha | Recorde × Ranking | Checkpoint × Save | Baralho × Tabuleiro
      | Gamão × Ludo | Sudoku × Caça-palavras`,
    lugares: `Praia × Piscina | Fazenda × Sítio | Montanha × Vulcão | Caverna × Túnel | Shopping × Supermercado
      | Farmácia × Hospital | Padaria × Lanchonete | Escola × Faculdade | Biblioteca × Livraria | Museu × Castelo
      | Circo × Teatro | Zoológico × Aquário | Aeroporto × Rodoviária | Estação de metrô × Ponto de ônibus
      | Salão de beleza × Barbearia | Banco × Lotérica | Hotel × Pousada | Elevador × Escada rolante
      | Praça × Parque | Paris × Londres | Nova York × Las Vegas | Pirâmides × Machu Picchu | Torre Eiffel × Big Ben
      | Japão × China | Polo Norte × Antártida | Rio de Janeiro × Salvador | Pantanal × Amazônia | Garagem × Porão
      | Igreja × Cartório | Cachoeira × Rio | Ilha × Deserto | Acampamento × Floresta | Cinema × Estádio
      | Parque aquático × Clube | Posto × Pedágio | Delegacia × Presídio | Navio × Submarino | Roma × Atenas
      | Veneza × Amsterdã | Orlando × Miami | Buenos Aires × Santiago | México × Peru | Portugal × Espanha
      | Manaus × Belém | Fortaleza × Recife | Gramado × Campos do Jordão | Austrália × Nova Zelândia
      | Estados Unidos × Canadá | Cozinha × Banheiro | Varanda × Quintal | Creche × Buffet infantil
      | Mirante × Farol | Ponte × Viaduto | Coliseu × Muralha da China`,
    paises: `Brasil × Argentina | Uruguai × Paraguai | Chile × Peru | Bolívia × Equador | Colômbia × Venezuela
      | Guiana × Suriname | Panamá × Costa Rica | México × Guatemala | Cuba × Jamaica | Bahamas × Barbados
      | Portugal × Itália | Espanha × França | Estados Unidos × Inglaterra | Canadá × Rússia | Escócia × Irlanda
      | Alemanha × Áustria | Holanda × Bélgica | Suíça × Luxemburgo | Mônaco × Vaticano | Polônia × República Tcheca
      | Romênia × Hungria | Grécia × Turquia | Croácia × Sérvia | Suécia × Dinamarca | Noruega × Finlândia
      | Islândia × Nova Zelândia | Egito × Marrocos | Tunísia × Argélia | Angola × Moçambique | Cabo Verde × Malta
      | Nigéria × Camarões | Gana × Costa do Marfim | Quênia × Tanzânia | Etiópia × Senegal
      | África do Sul × Austrália | Japão × Coreia do Sul | China × Índia | Tailândia × Vietnã
      | Indonésia × Filipinas | Malásia × Singapura | Nepal × Mongólia | Irã × Líbano
      | Arábia Saudita × Jordânia | Catar × Emirados Árabes | Maldivas × Fiji`,
    musica: `Anitta × Ivete Sangalo | Raul Seixas × Cazuza | Rita Lee × Elis Regina | Zeca Pagodinho × Martinho da Vila
      | Xuxa × Eliana | Michael Jackson × Elvis Presley | Madonna × Lady Gaga | Shakira × Beyoncé
      | Beatles × Rolling Stones | Bob Marley × Gilberto Gil | Mozart × Beethoven | Violão × Guitarra
      | Piano × Órgão | Bateria × Pandeiro | Sanfona × Gaita | Flauta × Saxofone | Violino × Cavaquinho
      | Samba × Forró | Pagode × Axé | Rock × Funk | Reggae × Rap | Ópera × Coral | Karaokê × Serenata
      | Disco de vinil × Fita cassete | Fone de ouvido × Caixa de som | Maestro × DJ | Rádio × Podcast
      | Tango × Valsa | Hino Nacional × Parabéns | Roberto Carlos × Caetano Veloso | Tim Maia × Jorge Ben Jor
      | Gal Costa × Maria Bethânia | Chico Buarque × Tom Jobim | Marília Mendonça × Ana Castela
      | Gusttavo Lima × Luan Santana | Luiz Gonzaga × Alceu Valença | Taylor Swift × Adele | Rihanna × Katy Perry
      | Bruno Mars × Justin Bieber | Freddie Mercury × Mick Jagger | BTS × Backstreet Boys | AC/DC × Metallica
      | Harpa × Berimbau | Triângulo × Chocalho | Tambor × Cuíca | Ukulele × Banjo | Microfone × Megafone
      | Palco × Camarim | Refrão × Rima | Show × Ensaio | Playlist × Álbum | Rock in Rio × Lollapalooza
      | Frevo × Marchinha | Cantiga de roda × Canção de ninar | Cantor × Compositor`,
    profissoes: `Médico × Veterinário | Bombeiro × Salva-vidas | Porteiro × Zelador | Carteiro × Motoboy
      | Taxista × Caminhoneiro | Piloto × Astronauta | Aeromoça × Guia turístico | Cozinheiro × Churrasqueiro
      | Padeiro × Confeiteiro | Garçom × Barman | Açougueiro × Peixeiro | Feirante × Camelô
      | Agricultor × Jardineiro | Pescador × Marinheiro | Pedreiro × Pintor | Eletricista × Encanador
      | Mecânico × Borracheiro | Engenheiro × Arquiteto | Jornalista × Escritor | Fotógrafo × Cinegrafista
      | Ator × Dublador | Palhaço × Mágico | Costureira × Sapateiro | Cabeleireiro × Maquiador | Babá × Professora
      | Arqueólogo × Garimpeiro | Síndico × Prefeito | Dublê × Trapezista | Meteorologista × Astrólogo
      | Dentista × Manicure | Enfermeiro × Farmacêutico | Psicólogo × Padre | Personal trainer × Nutricionista
      | Fisioterapeuta × Massagista | Policial × Segurança | Detetive × Espião | Advogado × Juiz
      | Marceneiro × Serralheiro | Gari × Diarista | Cantor × Locutor | Bailarino × Ginasta | Modelo × Estilista
      | Tatuador × Cartunista | Youtuber × Apresentador | Cientista × Inventor | Vendedor × Corretor
      | Contador × Bancário | Recepcionista × Telefonista | Frentista × Manobrista | Coveiro × Vigia noturno
      | Pizzaiolo × Sushiman | Motorista × Cobrador | Chaveiro × Relojoeiro | Soldado × Guarda-costas`,
    festa18: `Cerveja × Chope | Caipirinha × Mojito | Cachaça × Tequila | Vinho × Espumante | Uísque × Conhaque
      | Quentão × Licor | Ressaca × Insônia | Camarote × Open bar | Happy hour × Festa da firma | Balada × Rave
      | Boteco × Pub | Saideira × Esquenta | Micareta × Festa à fantasia | Cantada × Piada de tiozão
      | Ficante × Contatinho | Selinho × Chupão | Motel × Drive-in | Vácuo × Bloqueio | Áudio vazado × Print
      | Tatuagem × Piercing | Lingerie × Pijama | Eu nunca × Jogo da garrafa | Ciúme × Dor de cotovelo
      | Globo espelhado × Luz negra | Sogra × Cunhado | Gim-tônica × Cuba-libre | Catuaba × Batida de coco
      | Sangria × Ponche | Comanda × Pulseirinha VIP | Casamento × Formatura | Match × Crush | Perfume × Batom
      | Salto alto × Minissaia | Baile funk × Roda de samba | Stalkear × Fofocar | Amizade colorida × Namoro
      | Noivado × Lua de mel | Energético × Isotônico | Pastel de feira × Dogão | Soluço × Enjoo | Pool party × Luau
      | Bloco de rua × Matinê | Drinque × Canapé`,
  };
  const pares = Object.keys(PARES).flatMap((tema) => lista(PARES[tema]).map((par) => {
    const [a, b] = par.split(' × ');
    return { a, b, tema };
  }));

  // Bico Calado: dicas de uma palavra, para qualquer tema.
  const DICAS = lista(`Vizinhos | Escândalo | Plantão | Promessa | Carona | Disfarce | Economia | Segredo | Traição | Inveja
    | Orgulho | Vergonha | Preguiça | Coragem | Susto | Surpresa | Vingança | Teimosia | Férias | Domingo
    | Madrugada | Infância | Vovó | Bebê | Adolescente | Aposentadoria | Aniversário | Casamento | Despedida
    | Reencontro | Herança | Família | Gêmeos | Solidão | Multidão | Barulho | Silêncio | Música | Cheiro
    | Tempero | Gelo | Fogo | Fumaça | Água | Vento | Lama | Poeira | Espuma | Areia | Sombra | Brilho | Neve
    | Tempestade | Verão | Inverno | Primavera | Amanhecer | Feriado | Natal | Relógio | Atraso | Pressa | Espera
    | Rotina | Moda | Futuro | Novidade | Fotografia | Luxo | Desconto | Imposto | Prejuízo | Presente | Coleção
    | Tesouro | Exagero | Altura | Profundidade | Velocidade | Lentidão | Peso | Equilíbrio | Força | Delicadeza
    | Miniatura | Gigante | Redondo | Pontudo | Macio | Áspero | Grudento | Escorregadio | Elástico | Listrado
    | Colorido | Dourado | Vermelho | Azul | Verde | Preto | Transparente | Oco | Torto | Perigo | Veneno
    | Fuga | Resgate | Emergência | Acidente | Cicatriz | Remédio | Alívio | Guerra | Paz | Briga
    | Rival | Aliado | Líder | Rei | Equipe | Fracasso | Aposta | Sorte | Azar | Truque
    | Desafio | Regra | Mistério | Pista | Mentira | Suspeito | Prisão | Fronteira | Culpa | Perdão | Magia
    | Monstro | Pesadelo | Sonho | Lenda | Maldição | Cobrança | Máscara | Capa | Viagem | Bagagem
    | Aventura | Estrada | Turista | Natureza | Trabalho | Diploma | Reunião | Greve
    | Ferramenta | Oficina | Receita | Conserto | Invenção | Eletricidade | Botão | Corda | Roda | Papel | Metal
    | Madeira | Vidro | Plástico | Tecido | Couro | Garra | Dente | Bigode | Casca | Semente | Raiz
    | Caçador | Rebanho | Extinção | Migração | Camuflagem | Coceira | Cócegas | Arrepio | Suor
    | Lágrima | Bocejo | Espirro | Fome | Sede | Gula | Lanche | Banquete | Fritura | Migalha | Bagunça
    | Limpeza | Mancha | Ferrugem | Mofo | Esconderijo | Telhado | Espaço | Aplauso | Vaia
    | Fantasia | Dança | Piada | Careta | Drama | Romance | Terror | Herói | Final | Celebridade
    | Bandeira | Bolso | Manual | Reciclagem | Improviso | Mania | Superstição | Curiosidade | Birra | Vaidade
    | Esperteza | Hipnose | Gargalhada | Conselho | Sermão | Elogio | Palpite | Convite | Abraço | Apelido
    | Sotaque | Encomenda | Vitrine | Propaganda | Alarme | Trânsito | Motor | Antena | Planeta | Lua | Estrela
    | Sol | Nuvem | Correnteza | Salto | Queda | Sobrevivência | Descoberta | Laboratório | Robô | Memória
    | Assinatura | Bilhete | Eco | Ritmo | Grito | Paquera | Sogra | Tradição | Colheita | Nó | Embalagem | Tampa
    | Elegância | Penteado | Disciplina | Cansaço | Energia | Crocante | Azedo | Amargo | Derretido | Multa
    | Bastidores | Espinho | Escama | Asa | Barriga | Bolha | Buraco | Poço | Âncora
    | Bússola | Telescópio | Ímã | Mola | Hélice | Pedal | Faísca | Cinza | Algodão | Seda | Renda | Laço | Franja
    | Maquiagem | Coroa | Trono | Duelo | Alvo | Explosão | Terremoto | Furacão | Trovão
    | Arco-íris | Eclipse | Foguete | Ilusão | Destino | Milagre | Fortuna | Dívida | Gorjeta | Mesada
    | Leilão | Falsificação | Mico | Tombo | Cambalhota | Rodopio | Ronco | Chulé | Vitamina
    | Dieta | Sirene | Buzina | Apagão | Satélite | Maré | Naufrágio | Tripulação | Roça | Selva | Atalho | Boato
    | Boia | Pegada | Filhote | Buquê | Noiva | Chupeta | Prova | Castigo | Rabisco | Diário | Charada | Senha
    | Charme | Timidez | Raiva | Nojo | Tédio | Exército | Moldura | Tinta | Reflexo | Inflável | Portátil
    | Descartável | Recheado | Peludo | Quadrado | Batuque | Freio | Zumbido | Rugido | Vexame | Rebeldia
    | Ternura | Ousadia | Resmungo | Fingimento | Passarela | Pólvora | Turbulência | Redemoinho | Saliva | Cobiça`);

  // Contrabando: palavras comuns, sem espaço, que cabem numa conversa se a pessoa der um jeitinho.
  const CONTRABANDO = {
    casa: `Interruptor | Vassoura | Travesseiro | Guarda-chuva | Tesoura | Liquidificador | Cadeado | Chinelo | Espelho
      | Lâmpada | Escada | Tapete | Cobertor | Gaveta | Balde | Martelo | Ventilador | Campainha | Panela | Sabonete
      | Chuveiro | Cortina | Despertador | Mochila | Envelope | Lanterna | Sofá | Geladeira | Torneira | Toalha
      | Botão | Agulha | Barbante | Caderno | Colher | Garrafa | Isqueiro | Janela | Prego | Pilha | Regador | Varal
      | Guardanapo | Bengala | Peneira | Óculos | Grampeador | Almofada | Maçaneta | Cabide | Binóculo`,
    comida: `Abacaxi | Pipoca | Mostarda | Farofa | Cebola | Melancia | Coxinha | Pudim | Azeitona | Cenoura | Brigadeiro
      | Amendoim | Limonada | Queijo | Panqueca | Gelatina | Linguiça | Pimenta | Biscoito | Lasanha | Goiabada
      | Ervilha | Beterraba | Sardinha | Pastel | Chiclete | Picolé | Mandioca | Feijão | Torrada | Paçoca
      | Salsicha | Canela | Morango | Vinagre | Sopa | Pepino | Manteiga | Sorvete | Empada`,
    animais: `Formiga | Papagaio | Tartaruga | Galinha | Mosquito | Cavalo | Borboleta | Jacaré | Coelho | Barata | Pombo
      | Girafa | Sapo | Lagartixa | Abelha | Elefante | Macaco | Tubarão | Pinguim | Urubu | Aranha | Coruja
      | Caranguejo | Camelo | Baleia | Minhoca | Morcego | Capivara | Ovelha | Pavão | Carrapato | Cachorro | Pulga
      | Grilo | Esquilo | Vaca`,
    lugares: `Padaria | Farmácia | Elevador | Aeroporto | Biblioteca | Rodoviária | Cachoeira | Fazenda | Museu | Shopping
      | Delegacia | Garagem | Hospital | Ponte | Piscina | Castelo | Ilha | Túnel | Zoológico | Mercado | Hotel
      | Teatro | Semáforo | Calçada | Oficina | Estátua | Barraca | Lanchonete | Montanha | Deserto | Portaria
      | Praça | Barbearia | Igreja | Estacionamento`,
    paises: `Brasil | Argentina | Uruguai | Paraguai | Chile | Peru | Colômbia | México | Cuba | Jamaica | Canadá
      | Portugal | Espanha | França | Itália | Alemanha | Inglaterra | Holanda | Suíça | Grécia | Rússia | Egito
      | Japão | China | Índia | Austrália`,
    profissoes: `Pescador | Dentista | Carteiro | Bombeiro | Padeiro | Porteiro | Encanador | Detetive | Palhaço | Professor
      | Motorista | Cozinheiro | Costureira | Astronauta | Marinheiro | Jardineiro | Garçom | Veterinário | Pedreiro
      | Cabeleireiro | Eletricista | Fotógrafo | Mágico | Açougueiro | Síndico | Sapateiro | Vigia | Cientista
      | Vendedor | Taxista | Pintor | Policial | Enfermeiro`,
    brasil: `Feira | Pandeiro | Fogueira | Carnaval | Novela | Bingo | Rifa | Marmita | Sanfona 
      | Quadrilha | Chimarrão | Rede | Caminhão | Pipa | Boleto | Gambiarra | Coqueiro | Mutirão | Rapadura
      | Carroça | Peteca | Orelhão | Simpatia | Vaquinha | Sotaque | Fusca | Caipira | Canga`,
    esportes: `Bicicleta | Patins | Raquete | Medalha | Capacete | Skate | Maratona | Natação | Boliche | Xadrez | Judô
      | Paraquedas | Cronômetro | Troféu | Ginástica | Tênis | Corrida | Academia | Quadra | Mergulho
      | Prancha | Luva | Campeão | Alongamento | Basquete | Vôlei | Boxe | Caminhada | Treino`,
    futebol: `Goleiro | Apito | Chuteira | Escanteio | Torcida | Ingresso | Arquibancada | Pênalti | Figurinha | Empate
 | Camisa | Juiz | Bola | Gramado | Estádio | Rival | Treinador | Campeonato | Zagueiro | Uniforme
      | Vestiário | Cartão | Reserva | Narrador | Goleada | Vaia | Craque`,
    musica: `Violão | Microfone | Maestro | Piano | Tambor | Flauta | Coral | Karaokê | Rádio | Bateria | Violino
      | Guitarra | Cantor | Assobio | Palco | Plateia | Refrão | Samba | Dança | Banda | Fone | Valsa | Sino
      | Serenata | Disco | Orquestra | Ensaio | Chocalho | Gaita`,
    filmes: `Vampiro | Pirata | Fantasma | Robô | Espião | Bruxa | Dinossauro | Cinema | Princesa | Herói | Vilão
      | Máscara | Tesouro | Monstro | Fantasia | Câmera | Rainha | Espada | Dragão | Poltrona | Legenda
      | Roteiro | Televisão | Cenário | Comédia | Lágrima`,
    games: `Dado | Baralho | Dominó | Teclado | Labirinto | Senha | Controle | Quebra-cabeça | Videogame | Tabuleiro
      | Sorteio | Recorde | Prêmio | Charada | Mímica | Moeda | Adivinha | Computador | Gincana | Adversário | Truco
      | Palito | Boneco | Aplicativo | Ioiô | Carrinho`,
  };
  const palavras = Object.keys(CONTRABANDO).flatMap((tema) => lista(CONTRABANDO[tema]).map((w) => ({ w, tema })));

  const PERGUNTAS = `
Qual foi seu maior perrengue de viagem?
Que mania da sua casa ninguém entende?
Como você explicaria o Brasil para um extraterrestre?
O que você faria se ficasse invisível por um dia?
Qual foi a pior comida que você já provou por educação?
Que objeto você sempre perde e onde ele costuma aparecer?
Como seria o seu domingo perfeito, do começo ao fim?
Que invenção está fazendo falta no mundo?
Se seu bicho preferido falasse, do que ele reclamaria?
Qual brincadeira de infância merecia virar esporte olímpico?
O que não pode faltar numa festa de aniversário?
Qual foi o presente mais esquisito que você já ganhou?
Se você abrisse um restaurante, como ele seria?
O que você levaria para uma ilha deserta e por quê?
Que barulho mais irrita você?
Conte um tombo, seu ou de outra pessoa, que rendeu risada.
Qual superpoder inútil você gostaria de ter?
Que recado você deixaria para ler quando fizer cem anos?
Como convencer uma criança a comer legumes?
Que tarefa de casa você inventa desculpa para não fazer?
Qual é a melhor desculpa para chegar atrasado?
O que tem de mais curioso na rua onde você mora?
Se a segunda-feira fosse uma pessoa, como ela seria?
Conte o final de um filme do jeito que você preferia.
Qual foi a última coisa que fez você gargalhar?
Como você sobreviveria uma semana sem celular?
Que comida tem gosto de infância para você?
Se pudesse morar em qualquer época, qual escolheria?
Qual seria sua primeira ordem se usasse uma coroa por um dia?
Qual é o jeito certo de montar um prato de almoço?
Que música gruda na sua cabeça e não sai mais?
Como seria a escola se os alunos mandassem?
Qual foi a maior confusão que você já viu numa fila?
O que você faria com um elefante de presente?
Que conselho de avó funciona de verdade?
Qual profissão você não aguentaria nem por um dia?
Como é o seu ritual antes de dormir?
Se chovesse comida, o que deveria cair do céu?
Qual foi o melhor passeio que você já fez?
Do que todo mundo gosta e você não vê graça nenhuma?
Qual é o seu plano para atacar a geladeira sem ninguém ouvir?
Que palavra ou gíria você acha engraçada e por quê?
Se sua família fosse um time, quem jogaria em qual posição?
O que você mais gosta de fazer num dia de chuva?
Qual foi a gambiarra mais genial que você já viu?
Como você venderia gelo para um pinguim?
Que personagem você convidaria para jantar?
O que daria errado se você cuidasse de um hotel?
Qual é o segredo de um churrasco inesquecível?
Que cheiro faz você lembrar de algum lugar?
O que as pessoas fazem no elevador que é muito estranho?
Conte uma vez em que você se perdeu no caminho.
Se os móveis da sua casa falassem, o que contariam?
Qual seria a sua entrada triunfal num programa de TV?
Que matéria nova você criaria para a escola?
O que você faria se acordasse no corpo de um gato?
Qual é a pior hora para o telefone tocar?
Como se comporta um brasileiro na praia?
Que coisa simples deixa o seu dia melhor?
Qual foi a maior arte que você aprontou na infância?
Se você tivesse um museu, o que estaria exposto nele?
O que nunca dá certo quando você tenta cozinhar?
Que bicho daria um péssimo motorista e por quê?
Como você organizaria a melhor festa junina da cidade?
Qual aparelho da sua casa parece ter vontade própria?
O que você faria com uma hora a mais por dia?
Que lugar você quer conhecer e o que faria lá?
Qual é a diferença entre visita boa e visita ruim?
Se inventassem um feriado seu, como seria comemorado?
Que filme de terror daria para fazer na sua casa?
O que você já tentou consertar e piorou?
Como seria um reality show com os seus vizinhos?
Que coisa você comprou e quase nunca usou?
O que sempre sobra e o que sempre falta na sua mala?
Conte como foi aprender a andar de bicicleta ou a nadar.
Qual seria o nome do seu barco e para onde ele iria?
Que regra você criaria para melhorar o trânsito?
Se o seu café da manhã fosse de rei, o que teria?
O que você aposta que não vai existir daqui a cem anos?
Qual é a melhor estratégia para ganhar no esconde-esconde?
Que notícia absurda você gostaria de ver no jornal?
Como você explicaria a internet para um pirata?
Qual foi a coincidência mais incrível que já aconteceu com você?
O que você faria se encontrasse um dinossauro no quintal?
Que talento escondido você tem ou gostaria de ter?
Qual é o pior lugar para sentir vontade de espirrar?
Se pudesse trocar de vida com um famoso, quem seria?
O que você põe na pizza e o que jamais poria?
Como é uma manhã de correria na sua casa?
Que coisa de antigamente deveria voltar?
Qual foi o dia mais quente ou mais frio de que você se lembra?
O que você ensinaria a um robô que morasse com você?
Que susto você levou e depois achou graça?
Se você fosse detetive, que mistério da casa investigaria?
Como fugir de uma conversa chata sem falta de educação?
Qual objeto do dia a dia merecia uma estátua?
O que você faria se passasse a noite num shopping fechado?
Que história a sua família repete em todo encontro?
Como seria a sua casa na árvore ideal?
Qual fruta ganharia uma briga entre todas as frutas?
O que torna alguém um bom vizinho?
Que time de super-heróis você montaria com os seus amigos?
O que você faz para o tempo passar numa sala de espera?
O que você colecionou ou gostaria de colecionar?
Como você acalmaria uma galinha nervosa?
Que apelido combina com o seu jeito e por quê?
Se o Natal fosse amanhã, o que faltaria arrumar?
Que esporte você inventaria usando só coisas da cozinha?
O que você responderia se um papagaio lhe pedisse conselhos?
Qual é a sua teoria para o sumiço das meias?
Qual foi a maior mentira boba em que você já acreditou?
O que você diria para convencer alguém a acordar cedo?
Que cor combina com o seu humor de hoje e por quê?
Se você tivesse um clone, que tarefa daria para ele?
Que nome você daria para um planeta novo e quem moraria lá?
O que seria diferente se todo mundo tivesse rabo?
Se as nuvens fossem de comer, que gosto teriam?
Qual é a pior coisa para ouvir logo cedo?
Como você gastaria uma fortuna em um só dia?
O que você esconderia se recebesse uma visita surpresa?
Que lei absurda você criaria para o mundo inteiro?
Qual foi o maior mico que você já pagou em público?
Se pudesse falar com os bichos, o que perguntaria primeiro?
Quem da sua turma sobreviveria a uma noite na selva e como?
O que você faria se encontrasse o seu sósia na rua?
Qual é a pior ideia que você já achou genial?
Que combinação estranha de comida você adora?
O que você venderia numa barraquinha só sua?
Se o seu cabelo tivesse vida própria, o que ele faria?
Como seria um casamento organizado por crianças?
Que coisa no seu bolso ou na sua bolsa conta mais sobre você?
O que você faria se a cidade ficasse sem luz por uma semana?
Qual é a sua tática para não dividir o doce preferido?
Que conselho você daria a quem tem medo de tudo?
Se você encolhesse até o tamanho de um dedo, o que faria?
Qual moda você nunca usaria, nem por aposta?
Que som você usaria para acordar a casa inteira?
Como você explicaria a palavra saudade a um estrangeiro?
O que você aprendeu do jeito mais difícil?
Qual foi a viagem de carro mais maluca da sua vida?
Se os dias da semana brigassem, quem ganharia?
O que um bebê deve pensar dos adultos?
Que promessa de Ano-Novo quase ninguém cumpre?
Qual é o jeito mais engraçado de pedir desculpa?
Se você fosse um prato de comida, qual seria e por quê?
O que você faria com uma máquina do tempo com defeito?
Que reclamação os seus sapatos fariam de você?
Como seria a previsão do tempo feita pela sua avó?
Qual é a conversa mais engraçada que você já ouviu num ônibus?
Se o mar fosse de refrigerante, o que mudaria no verão?
Que hábito dos adultos não faz sentido nenhum?
O que você faria se ganhasse um trem de verdade?
Que pergunta você faria a uma pessoa do ano 3000?
Como você convenceria um rei a lavar a louça?
O que deixa uma reunião de família mais animada?
Qual foi o maior exagero que você já ouviu de alguém?
Se o silêncio tivesse cheiro, qual seria?
Que tradição maluca você inventaria para a sua família?
Como se prepara o pior sanduíche do mundo?
Qual seria a manchete do jornal sobre o seu dia de hoje?
O que você guardaria para alguém abrir daqui a cinquenta anos?
Se as árvores andassem, o que mudaria na cidade?
Como você acabaria com o soluço de um gigante?
`.trim().split('\n').map((x) => x.trim());

  // Varal: "assunto | lado do 1 | lado do 100 | dica perto de 5; perto de 50; perto de 95", um grupo por bloco.
  // Assunto até 34 letras, pontas até 16, dicas até 24 e sem números. O bloco `adulto` só entra no 18+.
  const VARAL = {
    medida: `
Tamanho dos bichos | Minúsculo | Gigante | Pulga; Cachorro; Baleia-azul
Peso das coisas de casa | Levinho | Pesadíssimo | Guardanapo; Cadeira; Geladeira
Coisas que se movem | Devagar | Veloz | Lesma; Bicicleta; Avião a jato
Barulho das coisas | Silencioso | Ensurdecedor | Pena caindo; Chuveiro ligado; Trio elétrico
Temperatura das coisas | Gelado | Fervendo | Picolé; Água da piscina; Óleo de fritura
Dureza das coisas | Molinho | Duríssimo | Gelatina; Borracha escolar; Diamante
Preço das coisas | Baratinho | Caríssimo | Bala; Bicicleta; Castelo
Altura das coisas | Rasteiro | Altíssimo | Meio-fio; Poste de luz; Montanha
Tamanho das coisas redondas | Pequenina | Imensa | Ervilha; Bola de praia; Lua
Quanto tempo as coisas duram | Num piscar | Uma eternidade | Espirro; Férias escolares; Vida de tartaruga
Luz e brilho das coisas | Apagado | Ofuscante | Carvão; Abajur; Sol do meio-dia
Coisas lisas e ásperas | Lisinho | Arranhento | Vidro; Toalha de banho; Lixa grossa
Lugares e a distância daqui | Pertinho | Longíssimo | Quintal; Outra cidade; Plutão
Invenções, da velha à nova | Antiquíssima | Novinha | Roda; Rádio; Robô aspirador
Coisas que quebram | Inquebrável | Frágil demais | Pedra; Cadeira de plástico; Bolha de sabão
Força do cheiro | Quase nenhum | Fortíssimo | Copo de água; Pão no forno; Gambá
Quanto cabe dentro | Quase nada | Cabe de tudo | Dedal; Mochila; Navio cargueiro
Lugares com água | Rasinho | Profundíssimo | Poça; Piscina; Meio do oceano
Coisas compridas | Curtinho | Compridíssimo | Grampo; Sucuri; Estrada
Coisas finas e grossas | Fininho | Grossão | Fio de cabelo; Banana; Tronco de jequitibá
Tamanho dos brinquedos | Cabe no bolso | Enche a praça | Bolinha de gude; Velocípede; Roda-gigante
Tamanho das comidas | Miudinho | Enorme | Grão de arroz; Pão francês; Bolo de casamento
Coisas secas e molhadas | Sequinho | Encharcado | Areia do deserto; Toalha usada; Fundo do mar
Raro ou comum | Raríssimo | Por toda parte | Eclipse; Piano; Formiga
Lugares apertados ou espaçosos | Apertado | Imenso | Caixa de sapato; Sala de aula; Deserto
Coisas que grudam | Não gruda | Gruda demais | Vidro seco; Suco derramado; Supercola
Transportes e gente dentro | Vai sozinho | Cabe multidão | Patinete; Van; Navio de cruzeiro
Tempo para ficar pronto | Rapidinho | Demoradíssimo | Suco em pó; Bolo; Catedral
Coisas pontudas | Arredondado | Espeta muito | Bola de gude; Quina da mesa; Agulha
Lugares e a quantidade de gente | Vazio | Lotado | Ilha deserta; Padaria; Show na praia`,
    sensacao: `
Dores do dia a dia | Nem senti | Ai, socorro | Picada de pernilongo; Beliscão; Pedra no rim
Medos | Nem ligo | Pavor total | Sombra de árvore; Trovão; Tubarão por perto
Alegrias pequenas e grandes | Sorrisinho | Pulos de alegria | Achar uma moeda; Folga inesperada; Ganhar na loteria
Vergonhas | Nem corei | Quero sumir | Tropeçar sem ninguém ver; Esquecer um nome; Calça rasgada no palco
Coisas que irritam | Tanto faz | Que ódio | Sinal vermelho; Internet lenta; Furarem a fila
Coisas que dão sono | Olho arregalado | Apago na hora | Montanha-russa; Viagem de ônibus; Rede depois do almoço
Saudades | Nem lembro | Dói no peito | Prova de matemática; Recreio; Colo de avó
Coisas que cansam | Descanso puro | Acaba comigo | Deitar na rede; Varrer a casa; Maratona
Coisas nojentas | Tranquilo | Eca total | Terra na mão; Cabelo no ralo; Barata na sopa
Abraço de quem ou do quê | Que agonia | Que aconchego | Cacto; Vizinho; Avó
Surpresas | Já esperava | Queixo no chão | Chuva no verão; Visita sem avisar; Elefante no quintal
Frio na barriga | Nem um pouco | Barriga gelada | Escada rolante; Falar em público; Pular de paraquedas
Coisas que dão orgulho | Nada de mais | Peito estufado | Escovar os dentes; Montar um móvel; Salvar uma vida
Elogios | Morno | Derrete a alma | “Você é pontual”; “Que cabelo bonito”; “Você mudou minha vida”
O que faz rir | Nem sorrio | Perco o fôlego | Fila do banco; Piada do tio; Soluço no discurso
O que faz chorar de emoção | Olho seco | Choro de soluçar | Comercial de sabão; Formatura; Reencontro na estação`,
    comida: `
Comida para o café da manhã | Nada a ver | Perfeita | Feijoada; Pizza de ontem; Pão com manteiga
Comida que faz sujeira | Limpinha | Lambança | Uva; Sanduíche; Manga no dente
Ardido na boca | Suave | Pega fogo | Leite; Gengibre; Pimenta-malagueta
Comida doce ou nem tanto | Nada doce | Doce demais | Alface; Maçã; Leite condensado
Comida boa para a saúde | Bomba | Saúde pura | Balde de fritura; Pão com queijo; Salada de folhas
Sabores de sorvete | Que horror | Quero já | Sardinha; Uva-passa; Chocolate
Coisas para pôr na pizza | Um crime | Delícia | Pasta de dente; Abacaxi; Queijo derretido
Receitas e o trabalho que dão | Moleza | Só para chef | Pão com manteiga; Lasanha; Bolo de vários andares
Comida simples ou chique | Simplesinha | Chiquérrima | Pipoca; Estrogonofe; Caviar
Barulho ao mastigar | Nem se ouve | Croc croc croc | Pudim; Maçã; Torresmo
Comida que mata a fome | Nem fez cócega | Saí rolando | Biscoitinho; Misto-quente; Rodízio de massas
Comida para levar na excursão | Desastre | Ideia genial | Sopa quente; Ovo cozido; Biscoito
Combinações de comida | Argh | Par perfeito | Peixe com chocolate; Arroz com banana; Queijo com goiabada
Comida que criança ama | Faz careta | Pede mais | Jiló; Cenoura; Batata frita
Tempo que a comida aguenta | Estraga logo | Dura muito | Camarão; Queijo; Mel`,
    casa: `
Tarefas de casa | Que delícia | Que castigo | Regar as plantas; Varrer a sala; Limpar a privada
Coisas para levar numa mudança | Fácil de levar | Um sufoco | Almofada; Televisão; Piano
Coisas que somem em casa | Nunca some | Vive sumindo | Geladeira; Guarda-chuva; Tampa de pote
Coisas que fazem falta em casa | Só enfeita | Não vivo sem | Bibelô; Liquidificador; Vaso sanitário
Lugares para esconder um doce | Acham na hora | Ninguém acha | Meio da mesa; Gaveta de meias; Fundo falso da parede
Lugar para tirar um cochilo | Impossível | Um sonho | Formigueiro; Banco de ônibus; Rede na varanda
Barulhos da casa de madrugada | Nada de mais | Fujo correndo | Geladeira roncando; Porta rangendo; Risada no sótão
Coisas no fundo da gaveta | Normal | Muito esquisito | Caneta; Dente de leite; Cobra viva
O que o vizinho faz | Um anjo | Um pesadelo | Traz bolo; Canta no banho; Toca bateria à noite
Bagunças em casa | Quase nada | Passou furacão | Meia no chão; Brinquedos na sala; Farinha até no teto
Consertos em casa | Faço brincando | Chama alguém | Trocar a lâmpada; Pintar a parede; Refazer o telhado
Jeitos de acordar | Maravilhoso | Terrível | Cafuné; Despertador; Balde de água fria
Coisas de casa e quanto duram | Acaba logo | Fica de herança | Pão fresco; Tênis; Panela de ferro
Desculpas para não lavar a louça | Fraquinha | Perfeita | “Não quero”; “Estou com sono”; “Quebrei o braço”`,
    brasil: `
Roupa para ir à padaria | Discreta | Vira assunto | Camiseta; Pijama; Fantasia de galinha
O que levar para a praia | Só atrapalha | Não pode faltar | Edredom; Raquete; Protetor solar
Assunto para puxar na fila | Normal | Constrangedor | Calor de hoje; Dor nas costas; Briga de casal
O que parou o trânsito | Acontece muito | Inacreditável | Batidinha; Boi na pista; Disco voador
Gambiarras | Segura bem | Perigo total | Clipe no zíper; Fita no cano; Fio desencapado
Programas de domingo | Que chatice | Domingo perfeito | Faxina geral; Visita à tia; Praia com amigos
Ritmos para dançar | Calminho | Agitadíssimo | Canção de ninar; Bolero; Frevo
Esportes e jogos | Tranquilo | Radical | Dominó; Futebol; Asa-delta
Jeitos de viajar | Um sufoco | Um luxo | Lombo de jegue; Ônibus leito; Jatinho
Roupas para cada clima | Calor de rachar | Frio de congelar | Sunga; Calça jeans; Casaco de neve
Notícias numa cidade pequena | Nem comentam | Só se fala nisso | Galinha fugiu; Casamento na praça; Caiu um meteoro
Filas do dia a dia | Anda rápido | Não acaba nunca | Fila do pão; Fila do correio; Fila do show
Lugares para levar um turista | Roubada | Inesquecível | Rodoviária; Feira livre; Cataratas
Brincadeiras de rua | Sossegada | Corre-corre | Adivinhação; Amarelinha; Polícia e ladrão`,
    escola: `
Desculpas para chegar tarde | Esfarrapada | Convence todos | Chinelo sumiu; Ônibus atrasou; Enchente na rua
Atividades da escola | Um tédio | A melhor | Copiar do quadro; Aula de artes; Passeio no parque
Profissões e o perigo | Sossegada | Perigosíssima | Florista; Eletricista; Domador de leões
Profissões e a conversa | Caladinha | Fala sem parar | Relojoeiro; Motorista de táxi; Leiloeiro
Erros no trabalho | Ninguém notou | Vira lenda | Errar uma vírgula; Derramar café; Trancar o chefe
Motivos para bilhete da escola | Bobagem | Caso sério | Esqueceu o lápis; Dormiu na aula; Inundou o banheiro
Coisas na bolsa ou na mochila | Nunca uso | Uso todo dia | Bússola; Guarda-chuva; Chave de casa
Frases para dizer ao chefe | Pode falar | Nem pense | “Bom dia”; “Quero férias”; “Você ronca”
Empregos inventados | Fujo dessa | Meu sonho | Cheirador de meias; Contador de nuvens; Provador de sorvete
Coisas para aprender | Facinho | Dificílimo | Bater palmas; Andar de bicicleta; Pilotar foguete
Colega no trabalho em grupo | Só atrapalha | Salva a turma | Perde a cartolina; Traz o lanche; Faz a parte de todos
Lugares para estudar | Impossível | Ideal | Show de rock; Cozinha; Biblioteca
Como o tempo passa | Se arrasta | Voa | Fila de banco; Almoço; Recreio
Tamanho da responsabilidade | Quase nenhuma | Enorme | Apertar a campainha; Cuidar do gato; Pilotar um avião`,
    bicho: `
Bichos para ter em casa | Nem pensar | Perfeito | Crocodilo; Galinha; Cachorro
Fofura dos bichos | Credo | Que fofura | Barata; Tartaruga; Coelhinho
Esperteza dos bichos | Tontinho | Um gênio | Minhoca; Vaca; Golfinho
Perigo dos bichos | Inofensivo | Fuja já | Joaninha; Ganso bravo; Onça
Bichos e o sono | Elétrico | Dorminhoco | Beija-flor; Cachorro; Bicho-preguiça
Bicho solto na sala | Tudo em paz | Caos total | Caracol; Pato; Elefante
Carona nas costas de um bicho | Nem saio daqui | Melhor carona | Tartaruga; Vaca; Cavalo
Barulho dos bichos | Mudinho | Que berreiro | Peixe; Pato; Leão
Bichos no gol | Frangueiro | Paredão | Minhoca; Cachorro; Polvo
Elegância dos bichos | Desengonçado | Elegantíssimo | Sapo; Pombo; Cisne
Artes de um cachorro | Perdoo na hora | Que desastre | Latir à toa; Roer o chinelo; Comer o bolo da festa`,
    festa: `
Presentes de aniversário | Que furada | Melhor do mundo | Pedra; Caneca; Viagem dos sonhos
Fantasias de Carnaval | Sem esforço | Ganha o concurso | Lençol na cabeça; Pirata; Dragão que solta fumaça
Promessas de Ano-Novo | Moleza | Nunca cumpro | Beber água; Acordar cedo; Largar os doces
O que o convidado apronta | Comportado | Vexame | Ajuda a servir; Repete o bolo; Derruba a mesa
Decoração de festa | Simplesinha | Exagerada | Balão solto; Arranjo de flores; Cascata de chocolate
Passos de dança | Todo mundo faz | Só profissional | Bater o pé; Valsa; Salto mortal
Lugares para uma festa | Péssimo | Sensacional | Cemitério; Garagem; Parque aquático
Motivos para comemorar | Que exagero | Festa de arromba | Achar a chave; Passar de ano; Ganhar a Copa
Surpresas para o aniversariante | Estraga o dia | Dia perfeito | Esquecer a data; Cartão feito à mão; Festa com todo mundo
Roupa para ir a um casamento | Vexame | Arrasou | Pijama; Camisa xadrez; Vestido de gala
Jogos em família | Paz na mesa | Acaba em briga | Quebra-cabeça; Jogo da memória; Truco valendo a louça
O que anima uma festa | Murcha tudo | Explode a pista | Falta de luz; Bolo na mesa; Banda ao vivo`,
    fantasia: `
Superpoderes | Inútil | Invencível | Mudar a cor da unha; Falar com peixes; Parar o tempo
Na mochila para a selva | Peso morto | Salva a vida | Secador de cabelo; Espelho; Água potável
Monstros | Fofinho | Apavorante | Monstro de pelúcia; Múmia sonolenta; Dragão furioso
Planos de vilão | Travessura | Fim do mundo | Esconder uma meia; Roubar todo o sorvete; Explodir a Lua
Defesa contra zumbis | Já era | Estou a salvo | Travesseiro; Vassoura; Castelo com fosso
Pedidos ao gênio da lâmpada | Desperdício | Pedido genial | Palito de dente; Bicicleta nova; Saúde para todos
Cenas de filme | Dá sono | Nem respiro | Gente esperando ônibus; Discussão no jantar; Luta na beira do abismo
Companhia numa viagem ao espaço | Me tira daqui | Companhia ideal | Tio que não para de rir; Primo quieto; Melhor amigo
Coisas para tentar voar | Despenca | Voa lindamente | Tijolo; Guarda-chuva; Tapete mágico
Disfarces de espião | Pego na hora | Ninguém percebe | Melancia na cabeça; Bigode falso; Uniforme de garçom
Lugares malucos para morar | Deus me livre | Mudo hoje | Dentro do vulcão; Farol; Mansão na árvore
Truques de mágica | Já sei como faz | De cair o queixo | Moeda na orelha; Coelho na cartola; Sumir com um elefante`,
    absurdo: `
Hora de soltar um pum | Sem problema | Que tragédia | No banheiro; Na sala de casa; No altar
Histórias de pescador | Acredito | Mentira pura | Peixe pequeno; Peixe do meu tamanho; Peixe que cantava
Coisas para usar de travesseiro | Que tortura | Nas nuvens | Tijolo; Mochila; Urso de pelúcia
Coisas para usar de chapéu | Passa batido | Vira atração | Lenço; Balde; Aquário com peixe
Nomes para um cachorro | Comum | Sem noção | Rex; Farofa; Doutor Geladeira
Sustos do dia a dia | Nem pisquei | Quase desmaiei | Celular vibrando; Alguém atrás da porta; Freio que falha
Invenções malucas | Não serve | Preciso já | Guarda-chuva de papel; Garfo com ventilador; Robô que lava louça
Motivos para acordar alguém | Imperdoável | Ainda agradece | Contar uma piada; Barulho estranho; Casa pegando fogo
O que chutar no lugar da bola | Nem tente | Dá jogo | Bigorna; Latinha; Bola de meia
Jeitos de atravessar um rio | Loucura | Tranquilo | Montar no jacaré; Ir a nado; Passar pela ponte
Coisas para pedir ao vizinho | Normal | Que abuso | Xícara de açúcar; Furadeira; Carro para viajar
Jeitos de chegar a uma festa | Nem percebem | Entrada triunfal | A pé; De charrete; De helicóptero`,
    adulto: `
Cantadas | Vergonha alheia | Funciona | “Seu pai é padeiro?”; “Você vem sempre aqui?”; “Adorei o seu papo”
Sintomas de ressaca | Nem parece | Nunca mais bebo | Boca seca; Dor de cabeça; Abraçar a privada
Mensagens para o ex | Inofensiva | Apaga já | “Feliz aniversário”; “Sonhei com você”; “Estou na sua porta”
Lugares para um beijo daqueles | Comportado | Que ousadia | Portão de casa; Escada do prédio; Provador de loja
Força das bebidas | Fraquinha | Derruba na hora | Cerveja sem álcool; Vinho tinto; Cachaça artesanal
Papo de encontro às cegas | Pode falar | Fuga na certa | Viagens; Signo; Saudade do ex
Roupas para esquentar o clima | Esfria tudo | Pega fogo | Meia furada; Camisa social; Lingerie de renda
Micos na balada | Passa batido | Mudo de cidade | Derrubar o copo; Chorar no banheiro; Beijar a pessoa errada
Mentirinhas no namoro | Inocente | Dá término | “Adorei o presente”; “Já estou chegando”; “Não sou casado”
Apelidos de casal | Normal | Que vergonha | Amor; Docinho; Ursinho pimposo
Fotos para mandar no flerte | Comportada | Apimentada | Prato do almoço; Selfie no espelho; Só de toalha
O que a sogra flagrou | Dá para explicar | Sem explicação | Beijo no rosto; Chupão no pescoço; Só de cueca na sala
Destinos no fim da balada | Muito juízo | Perdição | Casa e cama; Lanche na esquina; Festa de desconhecidos
Sinais de interesse na paquera | Nem aí | Paixão total | Visualizou e sumiu; Curtiu uma foto; Pediu em casamento
Trilha sonora para namorar | Corta o clima | Clima total | Marcha militar; Música de elevador; Bolero coladinho
Presentes picantes | Inocente | Que safadeza | Caixa de bombom; Óleo de massagem; Algemas de pelúcia
Motivos para terminar | Frescura | Some daí | Ronca baixinho; Não lava a louça; Beijou a melhor amiga
Danças na balada | Comportada | Sensual demais | Passinho de lado; Forró agarradinho; Rebolar até o chão`,
  };
  const varal = Object.entries(VARAL).flatMap(([g, texto]) => texto.trim().split('\n').map((linha) => {
    const [w, de, ate, ex] = linha.split('|').map((x) => x.trim());
    const tema = { w, de, ate, ex: ex.split(';').map((x) => x.trim()), g };
    return g === 'adulto' ? { ...tema, a: true } : tema;
  }));

  PF.conteudo = {
    camelos: { pares },
    bico: { dicas: DICAS },
    contrabando: { palavras, perguntas: PERGUNTAS },
    varal,
  };
})(globalThis);
