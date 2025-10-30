import { LightningElement, wire, track, api } from "lwc";
import { NavigationMixin } from "lightning/navigation";
import { refreshApex } from "@salesforce/apex";
import { subscribe, unsubscribe } from "lightning/empApi";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getOpenTasksCount from "@salesforce/apex/WelcomeScreen.getOpenTasksCount";
import getCallsCount from "@salesforce/apex/WelcomeScreen.callsCount";
import getUpcomingEventsCount from "@salesforce/apex/WelcomeScreen.getUpcomingEventsCount";
import getObjectsCounts from "@salesforce/apex/WelcomeScreen.getObjectsCounts";
import getLeadCounts from "@salesforce/apex/WelcomeScreen.getLeadCounts";
import getUserFirstName from "@salesforce/apex/WelcomeScreen.getUserFirstName";
import getLeadsWithoutCalls from "@salesforce/apex/WelcomeScreen.getLeadsWithoutCalls";
import getUserActivities from "@salesforce/apex/WelcomeScreen.getUserActivities";
import getLeadsInteressadoCount from "@salesforce/apex/WelcomeScreen.getLeadsInteressadoCount";
import getLeadsSemInteresseCount from "@salesforce/apex/WelcomeScreen.getLeadsSemInteresseCount";
import getLeadsSemContatoCount from "@salesforce/apex/WelcomeScreen.getLeadsSemContatoCount";
import getLeadsNaoAtendeuCount from "@salesforce/apex/WelcomeScreen.getLeadsNaoAtendeuCount";
import getLeadsInvalidoCount from "@salesforce/apex/WelcomeScreen.getLeadsInvalidoCount";
import getLeadsSemPerfilCount from "@salesforce/apex/WelcomeScreen.getLeadsSemPerfilCount";
import getLeadsMaisDeMilhaoCount from "@salesforce/apex/WelcomeScreen.getLeadsMaisDeMilhaoCount";
import getLeadsSemClassificacaoCount from "@salesforce/apex/WelcomeScreen.getLeadsSemClassificacaoCount";
import getLeadsDay11Count from "@salesforce/apex/WelcomeScreen.getLeadsDay11Count";
import getLeadsFriosCount from "@salesforce/apex/WelcomeScreen.getLeadsFriosCount";
import getLeadsRetornarDepoisCount from "@salesforce/apex/WelcomeScreen.getLeadsRetornarDepoisCount";
import getClientesEmProspeccaoCount from "@salesforce/apex/WelcomeScreen.getClientesEmProspeccaoCount";
import getClientesReinoCount from "@salesforce/apex/WelcomeScreen.getClientesReinoCount";
import getUserEvents from "@salesforce/apex/WelcomeScreen.getUserEvents";
import getUserOpenTasks from "@salesforce/apex/WelcomeScreen.getUserOpenTasks";
import { publish } from "c/messageService";

export default class WelcomeScreen extends NavigationMixin(LightningElement) {
  openTasksCount;
  callsCount;
  upcomingEventsCount;
  objectsCounts = { leads: 0, accounts: 0, opportunities: 0, contacts: 0 };
  leadCounts = { unopened: 0, opened: 0 };
  currentDateTime = this.getCurrentDateTime();
  subscription = {};
  channelName = "/data/Record/*";
  userFirstName = "";
  leadsWithoutCalls = 0;
  leadsInteressadoCount = 0;
  leadsSemInteresseCount = 0;
  leadsSemContatoCount = 0;
  leadsNaoAtendeuCount = 0;
  leadsInvalidoCount = 0;
  leadsSemPerfilCount = 0;
  leadsMaisDeMilhaoCount = 0;
  leadsSemClassificacaoCount = 0;
  leadsFriosCount = 0; // Contador para leads onde maisdeMilhao = False
  leadsDay11Count = 0;
  leadsRetornarDepoisCount = 0;
  clientesEmProspeccaoCount = 0; // Contador para clientes onde emProspeccao__c = true
  clientesReinoCount = 0; // Contador para clientes onde emProspeccao__c = false
  @track showKanban = false;
  @track isModalOpen = false;
  @track isChangesModalOpen = false;
  @track isHistoryModalOpen = false;
  @track isHistoryLoading = false;
  @track isAppointmentModalOpen = false;
  @track selectedCard = null;
  @track activeFlow = "tela_ConverterLead";
  @track modalTitle = "Criar Lead";
  @track isEditMode = false;
  @track isCustomizationModalOpen = false;
  @track isResetConfirmationOpen = false;
  @track activeHistoryTab = "all";
  @track filteredActivities = [];
  @track searchTerm = "";
  @track originalFilteredActivities = [];
  @track dayFilter = "";
  @track monthFilter = "";
  @track yearFilter = "";
  @track dayFilterOptions = [];
  @track monthFilterOptions = [];
  @track yearFilterOptions = [];
  @track activitiesOffset = 0;
  @track activitiesBatchSize = 20;
  @track activitiesTotalCount = 0;
  @track isLoadingMoreActivities = false;

  @track allUserEvents = [];
  @track userEvents = [];
  @track eventsCount = 0;
  @track eventsOffset = 0;
  @track eventsBatchSize = 6;
  @track isLoadingMoreEvents = false;

  @track allUserOpenTasks = [];
  @track userOpenTasks = [];
  @track openTasksListCount = 0;
  @track openTasksOffset = 0;
  @track tasksBatchSize = 6;
  @track isLoadingMoreTasks = false;

  @track availableCardTypes = [
    { id: "lead", label: "Leads", selected: true },
    { id: "account", label: "Clientes", selected: true },
    { id: "opportunity", label: "Oportunidades", selected: true },
    { id: "contact", label: "Contatos", selected: true },
    { id: "task", label: "Tarefas", selected: false },
    { id: "call", label: "Chamadas", selected: false },
    { id: "event", label: "Compromissos", selected: false }
  ];
  @track recentChanges = [
    {
      id: "change-9",
      title: "Novo componente de chamada na barra utilitária",
      description:
        "Foi adicionado um novo componente de chamada na barra utilitária para facilitar o registro de chamadas de qualquer lugar do sistema.",
      date: new Date(2025, 4, 7).toLocaleDateString("pt-BR")
    },
    {
      id: "change-8",
      title: "Correção no contador de tarefas abertas",
      description:
        "O contador de tarefas no cabeçalho e no card de tarefas agora exibe corretamente apenas as tarefas que estão abertas, excluindo as tarefas concluídas.",
      date: new Date().toLocaleDateString("pt-BR")
    },
    {
      id: "change-7",
      title: "Implementação de notificações",
      description:
        "Adicionado sistema de notificações para alertar sobre eventos importantes.",
      date: new Date().toLocaleDateString("pt-BR")
    },
    {
      id: "change-6",
      title: "Contadores detalhados de Leads",
      description:
        "Implementados contadores específicos para diferentes tipos de leads (Interessado, Inválido, Não Atendeu, etc.) nos cards.",
      date: new Date().toLocaleDateString("pt-BR")
    },
    {
      id: "change-5",
      title: "Melhorias no histórico de atividades",
      description:
        "Foi adicionado o ícone de relógio no botão de histórico, implementação de ícones específicos para cada tipo de atividade e ajustes no modal para usar o botão de fechar nativo do SLDS.",
      date: new Date().toLocaleDateString("pt-BR")
    },
    {
      id: "change-4",
      title: "Navegação aprimorada de Leads",
      description:
        "Os indicadores de leads 'Não visualizados' e 'Visualizados' agora são botões que direcionam para as respectivas listas filtradas.",
      date: "22/04/2025"
    },
    {
      id: "change-1",
      title: "Visualizar chamadas e ajustes nas tarefas",
      description:
        "Agora o indicador de tarefas mostra apenas as tarefas abertas, não mais as chamadas registradas. O botão de chamadas registradas foi adicionado.",
      date: "18/04/2024"
    },
    {
      id: "change-2",
      title: "Novo contador de Leads",
      description:
        "Adição de um contador de leads não visualizados e visualizados.",
      date: "18/04/2024"
    },
    {
      id: "change-3",
      title: "Registrar chamadas rapidamente",
      description:
        "Agora é possível registrar chamadas rapidamente clicando no botão Registrar nova chamada. O botão Importa Lead foi removido.",
      date: "18/04/2024"
    }
  ];

  @track userActivities = [];
  wiredUserActivitiesResult;

  @track cardOrder = ["lead", "account", "opportunity", "event"];
  draggingCard = null;
  dragOverCard = null;
  initialDragIndex = null;

  wiredTasksResult;
  wiredEventsResult;
  wiredObjectsResult;
  wiredLeadCountsResult;
  wiredLeadsWithoutCallsResult;
  wiredLeadsInteressadoResult;
  wiredLeadsSemInteresseResult;
  wiredLeadsSemContatoResult;
  wiredLeadsNaoAtendeuResult;
  wiredLeadsInvalidoResult;
  wiredLeadsSemPerfilResult;
  wiredLeadsMaisDeMilhaoResult;
  wiredLeadsSemClassificacaoResult;
  wiredUserEventsResult;
  wiredLeadsDay11Result;

  @wire(getUserFirstName)
  wiredUserName({ error, data }) {
    if (data) {
      this.userFirstName = data;
    } else if (error) {
      // console.error("Error loading user name:", error);
      this.userFirstName = "Usuário";
    }
  }

  // Propriedades API para saudações e mensagem personalizáveis
  @api customGreetingMorning = "Bom dia";
  @api customGreetingAfternoon = "Boa tarde";
  @api customGreetingEvening = "Boa noite";
  @api customMessage = "Experimente o novo Modo de edição ✏️";

  // Propriedade para controlar a exibição do aviso da barra utilitária
  @track showUtilityBarNotification = false;

  connectedCallback() {
    this.updateDateTime();
    this.handleSubscribe();
    window.addEventListener("keydown", this.handleKeyDown.bind(this));
    this.loadCardOrderFromStorage();
    this.refreshData();
    this.initUtilityBarNotification();
  }
  disconnectedCallback() {
    this.handleUnsubscribe();
    window.removeEventListener("keydown", this.handleKeyDown.bind(this));
  }

  // Método para inicializar e mostrar a notificação da barra utilitária
  initUtilityBarNotification() {
    // Verifica se o usuário já viu o aviso anteriormente
    const hasSeenNotification = localStorage.getItem(
      "utilityBarNotificationSeen"
    );

    if (!hasSeenNotification) {
      // Mostra a notificação diretamente
      this.showUtilityBarNotification = true;
    }
  }

  // Método para dispensar a notificação
  dismissUtilityBarNotification() {
    this.showUtilityBarNotification = false;
    // Armazena que o usuário já viu a notificação
    localStorage.setItem("utilityBarNotificationSeen", "true");
  }

  // Método para direcionar o usuário para o componente de chamada
  navigateToCallUtility() {
    // Marca a notificação como vista
    this.dismissUtilityBarNotification();

    // Aqui podemos adicionar uma lógica para destacar ou abrir a barra utilitária
    // Se houver um evento ou método específico para isso, como:
    // const utilityBarEvent = new CustomEvent('utilitybaraction', {
    //   detail: { action: 'open', name: 'chamada' }
    // });
    // this.dispatchEvent(utilityBarEvent);

    // Ou simplesmente mostrar uma mensagem de ajuda
    const toastEvent = new ShowToastEvent({
      title: "Acesse o componente de chamada",
      message:
        "Clique no ícone de telefone na barra de utilitários no rodapé da página",
      variant: "info"
    });
    this.dispatchEvent(toastEvent);
  }

  loadCardOrderFromStorage() {
    try {
      const savedOrder = localStorage.getItem("welcomeScreenCardOrder");
      if (savedOrder) {
        const parsedOrder = JSON.parse(savedOrder);
        if (
          parsedOrder &&
          Array.isArray(parsedOrder) &&
          parsedOrder.length > 0
        ) {
          this.cardOrder = parsedOrder;
          // console.log("Card order carregada do localStorage:", this.cardOrder);
        } else {
          // console.log(
          //   "Card order inválida no localStorage, usando padrão:",
          //   this.cardOrder
          // );
        }
      } else {
        // console.log(
        //   "Nenhuma card order encontrada no localStorage, usando padrão:",
        //   this.cardOrder
        // );
      }
    } catch (error) {
      // console.error("Erro ao carregar ordem dos cards:", error);
    }
  }

  saveCardOrderToStorage() {
    try {
      if (
        this.cardOrder &&
        Array.isArray(this.cardOrder) &&
        this.cardOrder.length > 0
      ) {
        localStorage.setItem(
          "welcomeScreenCardOrder",
          JSON.stringify(this.cardOrder)
        );
        // console.log("Card order salva no localStorage:", this.cardOrder);
      } else {
        // console.error(
        //   "Tentativa de salvar card order inválida:",
        //   this.cardOrder
        // );
      }
    } catch (error) {
      // console.error("Erro ao salvar ordem dos cards:", error);
    }
  }

  handleKeyDown(event) {
    if (event.keyCode === 27) {
      if (this.isModalOpen) {
        this.closeModal();
      }
      if (this.isChangesModalOpen) {
        this.closeChangesModal();
      }
      if (this.isHistoryModalOpen) {
        this.closeHistoryModal();
      }
      if (this.isAppointmentModalOpen) {
        this.closeAppointmentModal();
      }
    }
  }

  handleSubscribe() {
    const messageCallback = () => {
      this.refreshData();
    };

    subscribe(this.channelName, -1, messageCallback).then((response) => {
      this.subscription = response;
    });
  }

  handleUnsubscribe() {
    unsubscribe(this.subscription);
  }

  handleRefresh() {
    this.refreshData();
    this.updateDateTime();
  }

  get cardsWrapperClass() {
    return this.showKanban ? "cards-wrapper blurred" : "cards-wrapper";
  }

  get orderedCards() {
    if (
      !this.cardOrder ||
      !Array.isArray(this.cardOrder) ||
      this.cardOrder.length === 0
    ) {
      // console.log("cardOrder inválido, usando padrão:", [
      //   "lead",
      //   "account",
      //   "opportunity",
      //   "event"
      // ]);
      this.cardOrder = ["lead", "account", "opportunity", "event"];
    }

    return this.cardOrder.map((cardType) => {
      return {
        id: cardType,
        isLead: cardType === "lead",
        isAccount: cardType === "account",
        isOpportunity: cardType === "opportunity",
        isContact: cardType === "contact",
        isTask: cardType === "task",
        isCall: cardType === "call",
        isEvent: cardType === "event"
      };
    });
  }

  getCurrentDateTime() {
    const date = new Date();
    const dateOptions = {
      day: "numeric",
      month: "long"
    };
    return new Intl.DateTimeFormat("pt-BR", dateOptions).format(date);
  }

  updateDateTime() {
    this.currentDateTime = this.getCurrentDateTime();
  }

  handleClick() {
    this.updateDateTime();
  }

  @wire(getCallsCount)
  wiredCalls(result) {
    this.wiredCallsResult = result;
    this.callsCount = result.data;
  }

  @wire(getOpenTasksCount)
  wiredTasks(result) {
    this.wiredTasksResult = result;
    if (result.data !== undefined) {
      this.openTasksCount = result.data;
      if (this.openTasksCount > 0 && this.allUserOpenTasks.length === 0) {
        this.loadInitialTasks();
      }
    } else if (result.error) {
      // console.error("Error getting open tasks count:", result.error);
      this.openTasksCount = 0;
    }
  }

  @wire(getUpcomingEventsCount)
  wiredEvents(result) {
    this.wiredEventsResult = result;
    this.upcomingEventsCount = result.data;
  }

  @wire(getObjectsCounts)
  wiredCounts(result) {
    this.wiredObjectsResult = result;
    if (result.data) {
      const contactsCount =
        result.data.contacts !== undefined ? result.data.contacts : 0;
      this.objectsCounts = {
        ...result.data,
        contacts: contactsCount
      };
    }
  }

  @wire(getLeadCounts)
  wiredLeadCounts(result) {
    this.wiredLeadCountsResult = result;
    if (result.data) {
      this.leadCounts = result.data;
    }
  }

  @wire(getLeadsWithoutCalls)
  wiredLeadsWithoutCalls(result) {
    this.wiredLeadsWithoutCallsResult = result;
    if (result.data) {
      this.leadsWithoutCalls = result.data;
    } else if (result.error) {
      // console.error("Error getting leads without calls:", result.error);
    }
  }

  @wire(getLeadsInteressadoCount)
  wiredLeadsInteressado(result) {
    this.wiredLeadsInteressadoResult = result;
    if (result.data) {
      this.leadsInteressadoCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads interessado count:", result.error);
    }
  }

  @wire(getLeadsSemInteresseCount)
  wiredLeadsSemInteresse(result) {
    this.wiredLeadsSemInteresseResult = result;
    if (result.data) {
      this.leadsSemInteresseCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads sem interesse count:", result.error);
    }
  }

  @wire(getLeadsSemContatoCount)
  wiredLeadsSemContato(result) {
    this.wiredLeadsSemContatoResult = result;
    if (result.data) {
      this.leadsSemContatoCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads sem contato count:", result.error);
    }
  }

  @wire(getLeadsRetornarDepoisCount)
  wiredLeadsRetornarDepois(result) {
    this.wiredLeadsRetornarDepoisResult = result;
    if (result.data) {
      this.leadsRetornarDepoisCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads retornar depois count:", result.error);
    }
  }

  @wire(getLeadsNaoAtendeuCount)
  wiredLeadsNaoAtendeu(result) {
    this.wiredLeadsNaoAtendeuResult = result;
    if (result.data) {
      this.leadsNaoAtendeuCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads não atendeu count:", result.error);
    }
  }

  @wire(getLeadsInvalidoCount)
  wiredLeadsInvalido(result) {
    this.wiredLeadsInvalidoResult = result;
    if (result.data) {
      this.leadsInvalidoCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads inválido count:", result.error);
    }
  }

  @wire(getLeadsSemPerfilCount)
  wiredLeadsSemPerfil(result) {
    this.wiredLeadsSemPerfilResult = result;
    if (result.data) {
      this.leadsSemPerfilCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads sem perfil count:", result.error);
    }
  }

  @wire(getLeadsMaisDeMilhaoCount)
  wiredLeadsMaisDeMilhao(result) {
    this.wiredLeadsMaisDeMilhaoResult = result;
    if (result.data) {
      this.leadsMaisDeMilhaoCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads +1 milhão count:", result.error);
    }
  }

  @wire(getLeadsFriosCount)
  wiredLeadsFrios(result) {
    this.wiredLeadsFriosResult = result;
    if (result.data) {
      this.leadsFriosCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads frios count:", result.error);
    }
  }

  @wire(getLeadsRetornarDepoisCount)
  wiredLeadsRetornarDepois(result) {
    this.wiredLeadsRetornarDepoisResult = result;
    if (result.data) {
      this.leadsRetornarDepoisCount = result.data;
    } else if (result.error) {
      // console.error("Error getting leads retornar depois count:", result.error);
    }
  }

  @wire(getLeadsSemClassificacaoCount)
  wiredLeadsSemClassificacao(result) {
    this.wiredLeadsSemClassificacaoResult = result;
    if (result.data) {
      this.leadsSemClassificacaoCount = result.data;
    } else if (result.error) {
      // console.error(
      //   "Error getting leads sem classificação count:",
      //   result.error
      // );
    }
  }

  @wire(getLeadsDay11Count)
  wiredLeadsDay11(result) {
    this.wiredLeadsDay11Result = result;
    if (result.data) {
      this.leadsDay11Count = result.data;
    } else if (result.error) {
      // console.error(
      //   "Error getting leads cadastrados dia 11 count:",
      //   result.error
      // );
    }
  }

  @wire(getClientesEmProspeccaoCount)
  wiredClientesEmProspeccao(result) {
    this.wiredClientesEmProspeccaoResult = result;
    if (result.data) {
      this.clientesEmProspeccaoCount = result.data;
    } else if (result.error) {
      // console.error(
      //   "Error getting clientes em prospecção count:",
      //   result.error
      // );
    }
  }

  @wire(getClientesReinoCount)
  wiredClientesReino(result) {
    this.wiredClientesReinoResult = result;
    if (result.data) {
      this.clientesReinoCount = result.data;
    } else if (result.error) {
      // console.error("Error getting clientes reino count:", result.error);
    }
  }

  @wire(getUserActivities, {
    limitSize: "$activitiesBatchSize",
    offset: "$activitiesOffset"
  })
  wiredUserActivities(result) {
    this.wiredUserActivitiesResult = result;
    if (result.data) {
      // Se temos dados e é o primeiro carregamento (offset 0), armazenar a contagem total
      if (result.data.length > 0 && this.activitiesOffset === 0) {
        this.activitiesTotalCount = result.data[0].totalCount || 0;
      }

      const activities = result.data.map((activity) => {
        let iconName = "utility:info";
        if (activity.type === "Call") {
          iconName = "standard:log_a_call";
        } else if (activity.type === "Task") {
          iconName = "standard:task";
        } else if (activity.type === "Evento") {
          iconName = "standard:event";
        } else if (activity.type === "Lead") {
          iconName = "standard:lead";
        } else if (activity.type === "Oportunidade") {
          iconName = "standard:opportunity";
        }

        return {
          ...activity,
          iconName: iconName
        };
      });

      // Atualizar ou anexar os dados
      if (this.activitiesOffset === 0) {
        this.userActivities = activities;
      } else {
        this.userActivities = [...this.userActivities, ...activities];
      }

      this.filterActivitiesByTab(this.activeHistoryTab);
      this.isLoadingMoreActivities = false;
    } else if (result.error) {
      // console.error("Erro ao carregar atividades:", result.error);
      this.userActivities = [];
      this.filteredActivities = [];
      this.originalFilteredActivities = [];
      this.isLoadingMoreActivities = false;
    }
  }

  @wire(getUserEvents, {
    limitSize: "$eventsBatchSize",
    offset: "$eventsOffset"
  })
  wiredUserEvents(result) {
    this.wiredUserEventsResult = result;
    if (result.data) {
      const events = result.data.map((event) => ({
        ...event,
        formattedDate: this.formatEventDate(event.StartDateTime),
        Owner: event.Owner ? event.Owner.Name : "N/A"
      }));
      if (this.eventsOffset > 0) {
        this.userEvents = [...this.userEvents, ...events];
      } else {
        this.allUserEvents = [...events];
        this.userEvents = [...events];
      }
      this.isLoadingMoreEvents = false;
    } else if (result.error) {
      // console.error("Error fetching user events:", result.error);
      this.allUserEvents = [];
      this.userEvents = [];
      this.isLoadingMoreEvents = false;
    }
  }

  loadMoreEvents() {
    if (this.eventsOffset >= this.allUserEvents.length) {
      return;
    }
    this.isLoadingMoreEvents = true;
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    setTimeout(() => {
      const nextBatch = this.allUserEvents.slice(
        this.eventsOffset,
        this.eventsOffset + this.eventsBatchSize
      );
      this.userEvents = [...this.userEvents, ...nextBatch];
      this.eventsOffset += this.eventsBatchSize;
      this.isLoadingMoreEvents = false;
    }, 300);
  }

  handleEventScroll(event) {
    const container = event.target;
    if (
      container.scrollTop + container.clientHeight >=
        container.scrollHeight - 50 &&
      !this.isLoadingMoreEvents &&
      this.eventsOffset < this.eventsCount
    ) {
      this.loadMoreEvents();
    }
  }

  formatEventDate(dateTimeString) {
    if (!dateTimeString) return "";
    try {
      const date = new Date(dateTimeString);
      const options = {
        weekday: "long",
        day: "numeric",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      };
      return new Intl.DateTimeFormat("pt-BR", options).format(date);
    } catch (e) {
      // console.error("Error formatting date:", dateTimeString, e);
      return dateTimeString;
    }
  }

  refreshData() {
    refreshApex(this.wiredTasksResult);
    refreshApex(this.wiredEventsResult);
    refreshApex(this.wiredObjectsResult);
    refreshApex(this.wiredLeadCountsResult);
    refreshApex(this.wiredLeadsWithoutCallsResult);
    refreshApex(this.wiredLeadsInteressadoResult);
    refreshApex(this.wiredLeadsSemInteresseResult);
    refreshApex(this.wiredLeadsSemContatoResult);
    refreshApex(this.wiredLeadsNaoAtendeuResult);
    refreshApex(this.wiredLeadsInvalidoResult);
    refreshApex(this.wiredLeadsSemPerfilResult);
    refreshApex(this.wiredLeadsMaisDeMilhaoResult);
    refreshApex(this.wiredLeadsSemClassificacaoResult);
    refreshApex(this.wiredLeadsDay11Result);
    refreshApex(this.wiredUserEventsResult).then(() => {
      this.eventsOffset = 0;
      this.userEvents = [];
      this.loadMoreEvents();
    });

    this.loadInitialTasks();

    if (this.wiredUserActivitiesResult) {
      refreshApex(this.wiredUserActivitiesResult);
    }
  }

  get formattedDate() {
    return this.currentDateTime;
  }

  get greeting() {
    const hour = new Date().getHours();
    let greeting = "";

    if (hour >= 5 && hour < 12) {
      greeting = this.customGreetingMorning;
    } else if (hour >= 12 && hour < 18) {
      greeting = this.customGreetingAfternoon;
    } else {
      greeting = this.customGreetingEvening;
    }

    return greeting;
  }

  navigateToList(objectApiName, filterName) {
    const navConfig = {
      type: "standard__objectPage",
      attributes: {
        objectApiName: objectApiName,
        actionName: "list"
      },
      state: {
        filterName: filterName
      }
    };

    this[NavigationMixin.Navigate](navConfig);
  }

  navigateToTasks(event) {
    if (event) {
      event.preventDefault();
    }
    this.navigateToList("Task", "OpenTasks");
  }

  navigateToEvents(event) {
    if (event) {
      event.preventDefault();
    }
    this.navigateToList("Event", "MyUpcomingEvents");
  }

  navigateToCalendar(event) {
    if (event) {
      event.preventDefault();
    }

    // Navigate to the calendarioReino Lightning Web Component
    this[NavigationMixin.Navigate]({
      type: "standard__navItemPage",
      attributes: {
        apiName: "calendarioReino"
      }
    });
  }

  navigateToEventRecord(event) {
    const eventId = event.currentTarget.dataset.id;
    if (event) {
      event.stopPropagation();
    }
    this[NavigationMixin.Navigate]({
      type: "standard__recordPage",
      attributes: {
        recordId: eventId,
        objectApiName: "Event",
        actionName: "view"
      }
    });
  }

  navigateToCalls(event) {
    if (event) {
      event.preventDefault();
    }
    this.navigateToList("Task", "ChamadasRegistradas");
  }
  navigateToLeads(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      const targetId = event.currentTarget.dataset.id;
      if (targetId === "non-visualized-leads-btn") {
        event.stopPropagation();
        this.navigateToNonVisualizedLeads();
        return;
      } else if (targetId === "visualized-leads-btn") {
        event.stopPropagation();
        this.navigateToVisualizedLeads();
        return;
      } else if (targetId === "leads-day11-btn") {
        event.stopPropagation();
        this.navigateToLeadsAtribuidosHoje();
        return;
      }
    }
    this.navigateToList("Lead", "TodaysLeads");
  }

  navigateToNonVisualizedLeads(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "LeadsNaoVisualizados");
  }

  navigateToVisualizedLeads(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "LeadsVisualizados");
  }
  navigateToLeadsAtribuidosHoje(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }
    if (event) {
      event.stopPropagation();
    }

    // Navegação para a lista filtrada TodaysLeads que mostra os leads do dia 11/05/2025
    this[NavigationMixin.Navigate]({
      type: "standard__objectPage",
      attributes: {
        objectApiName: "Lead",
        actionName: "list"
      },
      state: {
        filterName: "TodaysLeads"
      }
    });
  }

  navigateToLeadInteressado(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "leadInteressado_Lista");
  }

  navigateToLeadInvalido(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "leadInvalido_lista");
  }

  navigateToLeadNaoAtendeu(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "leadNaoAtendeu_lista");
  }

  navigateToLeadSemInteresse(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "leadSemInteresse_lista");
  }

  navigateToLeadSemContato(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "semContato");
  }

  navigateToLeadSemPerfil(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "leadSemPerfil_lista");
  }

  navigateToLeadSemClassificacao(event) {
    event.stopPropagation();
    this[NavigationMixin.Navigate]({
      type: "standard__objectPage",
      attributes: {
        objectApiName: "Lead",
        actionName: "list"
      },
      state: {
        filterName: "leadsSemClassificacao"
      }
    });
  }

  navigateToMaisDeMilhao(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "maisdeMilhao");
  }

  navigateToLeadsFrios(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "leadsFrios");
  }

  navigateToLeadsRetornarDepois(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "retornarDepois");
  }

  navigateToLeadsWithoutCalls(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "Leads_sem_Chamadas");
  }

  navigateToAccounts() {
    this.navigateToList("Account");
  }

  navigateToClientesEmProspeccao(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Account", "leadsEmProspecacaoLista");
  }

  navigateToClientesReino(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Account", "clientesReino");
  }

  navigateToOpportunities(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    this.selectedCard = "opportunities";
    this.showKanban = !this.showKanban;
    publish("toggleKanbanPerson", this.showKanban);
  }

  navigateToContacts() {
    this.navigateToList("Contact");
  }

  get opportunityCardClass() {
    return this.getCardClass(
      "opportunity-card",
      "oportunidade-acess metric-card"
    );
  }

  get contactCardClass() {
    return this.getCardClass("contact-card", "contact-acess metric-card");
  }

  get leadCardClass() {
    return this.getCardClass("lead", "metric-card lead-acess");
  }

  get accountCardClass() {
    return this.getCardClass("account", "metric-card cliente-acess");
  }

  get taskCardClass() {
    return this.getCardClass(
      "task",
      "metric-card slds-p-around_medium task-acess"
    );
  }

  get callCardClass() {
    return this.getCardClass("call", "metric-card lead-acess");
  }

  get unopenedLeadsLabel() {
    return this.leadCounts?.unopened || "0";
  }

  get openedLeadsLabel() {
    return this.leadCounts?.opened || "0";
  }

  get interessadosLeadsLabel() {
    return this.leadsInteressadoCount || "0";
  }

  get semInteresseLeadsLabel() {
    return this.leadsSemInteresseCount || "0";
  }

  get semContatoLeadsLabel() {
    return this.leadsSemContatoCount || "0";
  }

  get naoAtendeuLeadsLabel() {
    return this.leadsNaoAtendeuCount || "0";
  }

  get invalidoLeadsLabel() {
    return this.leadsInvalidoCount || "0";
  }

  get semPerfilLeadsLabel() {
    return this.leadsSemPerfilCount || "0";
  }

  get maisDeMilhaoLeadsLabel() {
    return this.leadsMaisDeMilhaoCount || "0";
  }

  get leadsWithoutCallsLabel() {
    return this.leadsWithoutCalls > 0 ? this.leadsWithoutCalls : 0;
  }

  get unclassifiedLeadsLabel() {
    return this.leadsSemClassificacaoCount > 0
      ? this.leadsSemClassificacaoCount
      : 0;
  }

  get leadsFriosLabel() {
    return this.leadsFriosCount || "0";
  }

  get retornarDepoisLabel() {
    return this.leadsRetornarDepoisCount || "0";
  }

  get clientesEmProspeccaoLabel() {
    return this.clientesEmProspeccaoCount || "0";
  }

  get clientesReinoLabel() {
    return this.clientesReinoCount || "0";
  }

  get hasUnclassifiedLeads() {
    return this.leadsSemClassificacaoCount > 0;
  }

  get hasUnansweredLeads() {
    return this.leadsNaoAtendeuCount > 0;
  }

  get leadsDay11Label() {
    return this.leadsDay11Count > 0 ? this.leadsDay11Count : 0;
  }

  get hasLeadsDay11() {
    return this.leadsDay11Count > 0;
  }

  get isDraggable() {
    return this.isEditMode;
  }

  get editIconName() {
    return this.isEditMode ? "utility:check" : "utility:edit";
  }

  get headerClass() {
    return `slds-box slds-box_xx-small slds-box_border date-task-container ${this.isEditMode ? "faded-in-edit-mode" : ""}`;
  }

  get greetingClass() {
    return `slds-m-top_large slds-m-bottom_large slds-align_absolute-center slds-text-align_center ${this.isEditMode ? "faded-in-edit-mode" : ""}`;
  }

  get actionButtonsClass() {
    return `slds-grid slds-m-top_medium action-buttons-container ${this.isEditMode ? "faded-in-edit-mode" : ""}`;
  }

  get changesButtonClass() {
    return `changes-button-container ${this.isEditMode ? "faded-in-edit-mode" : ""}`;
  }

  getCardClass(cardId, baseClass) {
    let classes = baseClass;

    if (this.draggingCard === cardId) {
      classes += " card-dragging";
    }

    if (this.isEditMode) {
      classes += " edit-mode-card";
    }

    return classes;
  }

  openLeadModal() {
    this.activeFlow = "tela_ConverterLead";
    this.modalTitle = "Criar Lead";
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
  }

  openChangesModal() {
    this.isChangesModalOpen = true;
  }

  closeChangesModal() {
    this.isChangesModalOpen = false;
  }

  openHistoryModal() {
    this.isHistoryModalOpen = true;
    this.isHistoryLoading = true;
    this.searchTerm = "";
    this.dayFilter = "";
    this.monthFilter = "";
    this.yearFilter = "";
    this.activitiesOffset = 0;

    refreshApex(this.wiredUserActivitiesResult)
      .then(() => {
        this.filterActivitiesByTab(this.activeHistoryTab);
        this.isHistoryLoading = false;
        this.initDateFilterOptions();
      })
      .catch((error) => {
        // console.error("Erro ao carregar atividades:", error);
        this.isHistoryLoading = false;
      });
  }

  closeHistoryModal() {
    this.isHistoryModalOpen = false;
  }

  openAppointmentModal() {
    this.isAppointmentModalOpen = true;
  }

  closeAppointmentModal() {
    this.isAppointmentModalOpen = false;
  }

  handleAppointmentSave(event) {
    // Handle appointment save event
    // console.log("Appointment saved:", event.detail);
    this.closeAppointmentModal();
    this.refreshData(); // Refresh data to update any counters or lists

    // Show success toast
    const toastEvent = new ShowToastEvent({
      title: "Sucesso",
      message: "Compromisso criado com sucesso!",
      variant: "success"
    });
    this.dispatchEvent(toastEvent);
  }

  // Método para filtrar o histórico por nome do lead (chamado pelo sidebarChamada)
  handleFilterCallHistory(event) {
    const leadName = event.detail.leadName;

    if (leadName) {
      // Abrir o modal de histórico
      this.isHistoryModalOpen = true;

      // Configurar para mostrar apenas chamadas
      this.activeHistoryTab = "call";

      // Definir o termo de pesquisa
      this.searchTerm = leadName;

      // Filtrar as atividades
      this.filterActivitiesByTab(this.activeHistoryTab);

      // Aplicar o filtro de pesquisa
      this.handleSearchChange({ target: { value: leadName } });
    }
  }

  handleFlowStatusChange(event) {
    if (
      event.detail.status === "FINISHED" ||
      event.detail.status === "FINISHED_SCREEN"
    ) {
      this.closeModal();
      this.refreshData();

      if (this.activeFlow === "tela_ConverterLead") {
        publish("newLead", { message: "Lead created" });
      }
    }
  }

  handleRegisterCall() {
    // Usar o utilitário nativo do Salesforce para registrar chamadas
    this[NavigationMixin.Navigate]({
      type: "standard__objectPage",
      attributes: {
        objectApiName: "Task",
        actionName: "new"
      },
      state: {
        defaultFieldValues: "Subject=Chamada,Type=Call",
        navigationLocation: "RELATED_LIST"
      }
    });
  }

  handleCreateNew() {
    this[NavigationMixin.Navigate]({
      type: "standard__objectPage",
      attributes: {
        objectApiName: "Opportunity",
        actionName: "new"
      }
    });
  }

  stopPropagation(event) {
    event.stopPropagation();
  }

  handleDragStart(event) {
    if (!this.isEditMode) {
      event.preventDefault();
      return;
    }

    const cardId = event.currentTarget.dataset.cardId;
    this.draggingCard = cardId;
    this.initialDragIndex = this.cardOrder.findIndex((id) => id === cardId);

    event.currentTarget.classList.add("card-dragging");

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", cardId);

    const cardsContainer = this.template.querySelector(".cards-container");
    cardsContainer.classList.add("dragging");

    const allCards = this.template.querySelectorAll(".card-column");
    allCards.forEach((card) => {
      card.classList.add("card-sorting");
    });
  }

  handleDragEnd(event) {
    event.currentTarget.classList.remove("card-dragging");

    this.draggingCard = null;
    this.dragOverCard = null;
    this.initialDragIndex = null;

    this.cardOrder = [...this.cardOrder];
  }

  handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";

    if (!this.draggingCard) return;

    const cardId = event.currentTarget.dataset.cardId;

    if (cardId === this.draggingCard) return;

    this.dragOverCard = cardId;
  }

  animateCardSwap() {}

  handleDrop(event) {
    event.preventDefault();

    const dropCardId = event.currentTarget.dataset.cardId;
    const dragCardId = this.draggingCard;

    if (dragCardId === dropCardId || !dragCardId) {
      return;
    }

    const dragIndex = this.cardOrder.indexOf(dragCardId);
    const dropIndex = this.cardOrder.indexOf(dropCardId);

    const newOrder = [...this.cardOrder];
    newOrder.splice(dragIndex, 1);
    newOrder.splice(dropIndex, 0, dragCardId);

    this.cardOrder = newOrder;

    this.saveCardOrderToStorage();
  }

  toggleEditMode() {
    this.isEditMode = !this.isEditMode;

    if (!this.isEditMode) {
      this.saveCardOrderToStorage();
    }
  }

  resetCardOrder() {
    this.isResetConfirmationOpen = true;
  }

  confirmResetCardOrder() {
    this.cardOrder = ["lead", "account", "opportunity"];

    this.cardOrder = [...this.cardOrder];

    this.saveCardOrderToStorage();

    this.isResetConfirmationOpen = false;

    // console.log("Ordem de cards resetada para padrão:", this.cardOrder);
  }

  cancelResetCardOrder() {
    this.isResetConfirmationOpen = false;
  }

  openCustomizationModal() {
    this.isCustomizationModalOpen = true;
  }

  closeCustomizationModal() {
    this.isCustomizationModalOpen = false;
  }

  applyCardCustomization() {
    if (this.cardOrder.length === 0) {
      this.cardOrder = ["lead"];
    }

    this.cardOrder = [...this.cardOrder];

    this.saveCardOrderToStorage();
    this.closeCustomizationModal();
  }

  handleCardClick(event) {
    if (this.isEditMode) {
      event.stopPropagation();
      return;
    }

    const navigationMethod = event.currentTarget.dataset.navigation;

    if (navigationMethod && typeof this[navigationMethod] === "function") {
      this[navigationMethod](event);
    }
  }

  loadInitialTasks() {
    this.openTasksOffset = 0;
    this.userOpenTasks = [];
    this.allUserOpenTasks = [];
    this.isLoadingMoreTasks = false;
    this.loadMoreTasks();
  }

  loadMoreTasks() {
    if (
      this.isLoadingMoreTasks ||
      this.openTasksOffset >= this.openTasksCount
    ) {
      return;
    }
    this.isLoadingMoreTasks = true;
    getUserOpenTasks({
      limitSize: this.tasksBatchSize,
      offset: this.openTasksOffset
    })
      .then((result) => {
        if (result && result.length > 0) {
          const newTasks = result.map((task) => ({
            ...task,
            formattedDate: this.formatTaskDate(task.ActivityDate),
            RelatedWho: task.Who ? task.Who.Name : "",
            RelatedWhat: task.What ? task.What.Name : ""
          }));
          this.userOpenTasks = [...this.userOpenTasks, ...newTasks];
          this.allUserOpenTasks = [...this.allUserOpenTasks, ...newTasks];
          this.openTasksOffset += newTasks.length;
          this.openTasksListCount = this.userOpenTasks.length;
        }
        this.isLoadingMoreTasks = false;
      })
      .catch((error) => {
        // console.error("Error loading more tasks:", error);
        this.isLoadingMoreTasks = false;
      });
  }

  handleTaskScroll(event) {
    const container = event.target;
    if (
      container.scrollTop + container.clientHeight >=
        container.scrollHeight - 50 &&
      !this.isLoadingMoreTasks &&
      this.openTasksOffset < this.openTasksCount
    ) {
      this.loadMoreTasks();
    }
  }

  formatTaskDate(dateString) {
    if (!dateString) return "Sem data de vencimento";
    try {
      const date = new Date(dateString + "T00:00:00");
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      if (date.getTime() === today.getTime()) {
        return "Hoje";
      } else if (date.getTime() === tomorrow.getTime()) {
        return "Amanhã";
      }

      const options = {
        day: "numeric",
        month: "numeric",
        year: "numeric"
      };
      return `Vence em: ${new Intl.DateTimeFormat("pt-BR", options).format(date)}`;
    } catch (e) {
      // console.error("Error formatting task date:", dateString, e);
      return dateString;
    }
  }

  initDateFilterOptions() {
    const uniqueDays = new Set();
    const uniqueMonths = new Set();
    const uniqueYears = new Set();

    // Obter data de hoje e ontem para adicionar aos filtros
    const today = new Date();
    const todayDay = today.getDate().toString().padStart(2, "0");

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayDay = yesterday.getDate().toString().padStart(2, "0");

    const monthNames = [
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
      "Julho",
      "Agosto",
      "Setembro",
      "Outubro",
      "Novembro",
      "Dezembro"
    ];

    this.userActivities.forEach((activity) => {
      if (
        activity.activityDate.startsWith("Hoje") ||
        activity.activityDate.startsWith("Ontem")
      ) {
        // Agora nós processamos as datas relativas (hoje/ontem) também
        // São tratadas de forma especial na interface
      } else {
        const dateParts = activity.activityDate.split(", ")[0].split("/");
        if (dateParts.length === 3) {
          const day = dateParts[0];
          const month = dateParts[1];
          const year = dateParts[2];

          uniqueDays.add(day);
          uniqueMonths.add(month);
          uniqueYears.add(year);
        }
      }
    });

    // Inicializar filtros com opção para todos
    this.dayFilterOptions = [{ label: "Todos", value: "" }];
    this.monthFilterOptions = [{ label: "Todos", value: "" }];
    this.yearFilterOptions = [{ label: "Todos", value: "" }];

    // Adicionar opções especiais para Hoje e Ontem nos filtros de dia
    this.dayFilterOptions.push({ label: "Hoje", value: "hoje" });
    this.dayFilterOptions.push({ label: "Ontem", value: "ontem" });

    // Adicionar os dias numéricos
    [...uniqueDays]
      .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
      .forEach((day) => {
        // Evitar duplicação com hoje/ontem
        if (day !== todayDay && day !== yesterdayDay) {
          this.dayFilterOptions.push({ label: day, value: day });
        }
      });

    // Adicionar os meses
    [...uniqueMonths]
      .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
      .forEach((month) => {
        const monthIndex = parseInt(month, 10) - 1;
        const monthName = monthNames[monthIndex];
        this.monthFilterOptions.push({
          label: `${monthName} (${month})`,
          value: month
        });
      });

    // Adicionar os anos
    [...uniqueYears].sort().forEach((year) => {
      this.yearFilterOptions.push({ label: year, value: year });
    });
  }

  filterActivitiesByTab(tabName) {
    this.activeHistoryTab = tabName;

    if (!this.userActivities || this.userActivities.length === 0) {
      this.filteredActivities = [];
      this.originalFilteredActivities = [];
      return;
    }

    let filteredList = [];

    if (tabName === "all") {
      filteredList = this.userActivities;
    } else if (tabName === "call") {
      filteredList = this.userActivities.filter(
        (activity) => activity.type === "Call"
      );
    } else if (tabName === "events") {
      filteredList = this.userActivities.filter(
        (activity) => activity.type === "Evento"
      );
    } else if (tabName === "leads") {
      filteredList = this.userActivities.filter(
        (activity) => activity.type === "Lead"
      );
    } else if (tabName === "opportunities") {
      filteredList = this.userActivities.filter(
        (activity) => activity.type === "Oportunidade"
      );
    } else if (tabName === "others") {
      filteredList = this.userActivities.filter(
        (activity) =>
          activity.type !== "Call" &&
          activity.type !== "Evento" &&
          activity.type !== "Lead" &&
          activity.type !== "Oportunidade"
      );
    }

    if (this.dayFilter || this.monthFilter || this.yearFilter) {
      filteredList = filteredList.filter((activity) => {
        // Verificar valores especiais "hoje" e "ontem" no filtro de dia
        if (
          this.dayFilter === "hoje" &&
          !activity.activityDate.startsWith("Hoje")
        ) {
          return false;
        }
        if (
          this.dayFilter === "ontem" &&
          !activity.activityDate.startsWith("Ontem")
        ) {
          return false;
        }

        // Quando o filtro de dia é "hoje" ou "ontem", já verificamos acima
        if (this.dayFilter === "hoje" || this.dayFilter === "ontem") {
          // Só aplicar filtros de mês e ano
          if (
            activity.activityDate.startsWith("Hoje") ||
            activity.activityDate.startsWith("Ontem")
          ) {
            return true; // Já verificamos o dia
          }
          // Para outras datas, verificar os filtros de mês e ano
          const dateParts = activity.activityDate.split(", ")[0].split("/");
          if (dateParts.length === 3) {
            const month = dateParts[1];
            const year = dateParts[2];

            const matchesMonth =
              !this.monthFilter || month === this.monthFilter;
            const matchesYear = !this.yearFilter || year === this.yearFilter;

            return matchesMonth && matchesYear;
          }
          return false;
        }

        // Comportamento normal para datas formatas dd/mm/yyyy
        if (activity.activityDate.startsWith("Hoje")) {
          return (
            (!this.dayFilter && !this.monthFilter && !this.yearFilter) ||
            this.isToday(this.dayFilter, this.monthFilter, this.yearFilter)
          );
        } else if (activity.activityDate.startsWith("Ontem")) {
          return (
            (!this.dayFilter && !this.monthFilter && !this.yearFilter) ||
            this.isYesterday(this.dayFilter, this.monthFilter, this.yearFilter)
          );
        }

        const dateParts = activity.activityDate.split(", ")[0].split("/");
        if (dateParts.length === 3) {
          const day = dateParts[0];
          const month = dateParts[1];
          const year = dateParts[2];

          const matchesDay = !this.dayFilter || day === this.dayFilter;
          const matchesMonth = !this.monthFilter || month === this.monthFilter;
          const matchesYear = !this.yearFilter || year === this.yearFilter;

          return matchesDay && matchesMonth && matchesYear;
        }

        return false;
      });
    }

    this.filteredActivities = filteredList;
    this.originalFilteredActivities = [...filteredList];

    if (this.searchTerm) {
      this.applySearch();
    }
  }

  applySearch() {
    if (!this.searchTerm) {
      this.filteredActivities = [...this.originalFilteredActivities];
      return;
    }

    const searchTermLower = this.searchTerm.toLowerCase();
    this.filteredActivities = this.originalFilteredActivities.filter(
      (activity) => {
        return (
          (activity.title &&
            activity.title.toLowerCase().includes(searchTermLower)) ||
          (activity.description &&
            activity.description.toLowerCase().includes(searchTermLower)) ||
          (activity.type &&
            activity.type.toLowerCase().includes(searchTermLower))
        );
      }
    );
  }

  handleSearchChange(event) {
    this.searchTerm = event.target.value;
    this.applySearch();
  }

  handleHistoryTabChange(event) {
    const tabName = event.currentTarget.dataset.tabValue;
    this.filterActivitiesByTab(tabName);
  }

  get eventCardClass() {
    return this.getCardClass(
      "event",
      "metric-card slds-p-around_medium event-acess"
    );
  }

  navigateToLeadsWithCalls(event) {
    if (this.isEditMode) {
      if (event) {
        event.stopPropagation();
      }
      return;
    }

    if (event) {
      event.stopPropagation();
    }
    this.navigateToList("Lead", "Leadscomchamadas");
  }

  navigateToTaskRecord(event) {
    const taskId = event.currentTarget.dataset.id;
    if (event) {
      event.stopPropagation();
    }

    if (this.isEditMode) return;

    this[NavigationMixin.Navigate]({
      type: "standard__recordPage",
      attributes: {
        recordId: taskId,
        objectApiName: "Task",
        actionName: "view"
      }
    });
  }

  get cardSelectionOptions() {
    return this.availableCardTypes.map((cardType) => ({
      label: cardType.label,
      value: cardType.id
    }));
  }

  get selectedCardValues() {
    return this.cardOrder.filter((cardId) =>
      this.availableCardTypes.some((type) => type.id === cardId)
    );
  }

  handleCardSelectionChange(event) {
    if (event.detail.value && event.detail.value.length > 0) {
      this.cardOrder = [...event.detail.value];
    }
  }

  get isAllTabActive() {
    return this.activeHistoryTab === "all";
  }

  get isEventsTabActive() {
    return this.activeHistoryTab === "events";
  }

  get isLeadsTabActive() {
    return this.activeHistoryTab === "leads";
  }

  get isOpportunitiesTabActive() {
    return this.activeHistoryTab === "opportunities";
  }

  get isOthersTabActive() {
    return this.activeHistoryTab === "others";
  }

  get callTabClass() {
    return `slds-tabs_default__item ${this.activeHistoryTab === "call" ? "slds-is-active" : ""}`;
  }

  get isCallTabActive() {
    return this.activeHistoryTab === "call";
  }

  get allTabClass() {
    return `slds-tabs_default__item ${this.activeHistoryTab === "all" ? "slds-is-active" : ""}`;
  }

  get eventsTabClass() {
    return `slds-tabs_default__item ${this.activeHistoryTab === "events" ? "slds-is-active" : ""}`;
  }

  get leadsTabClass() {
    return `slds-tabs_default__item ${this.activeHistoryTab === "leads" ? "slds-is-active" : ""}`;
  }

  get opportunitiesTabClass() {
    return `slds-tabs_default__item ${this.activeHistoryTab === "opportunities" ? "slds-is-active" : ""}`;
  }

  get othersTabClass() {
    return `slds-tabs_default__item ${this.activeHistoryTab === "others" ? "slds-is-active" : ""}`;
  }

  handleDateFilterChange(event) {
    const filter = event.target.dataset.filter;
    const value = event.target.value;

    if (filter === "day") {
      this.dayFilter = value;
    } else if (filter === "month") {
      this.monthFilter = value;
    } else if (filter === "year") {
      this.yearFilter = value;
    }

    this.filterActivitiesByTab(this.activeHistoryTab);
  }

  isToday(day, month, year) {
    const today = new Date();
    const todayDay = today.getDate().toString().padStart(2, "0");
    const todayMonth = (today.getMonth() + 1).toString().padStart(2, "0");
    const todayYear = today.getFullYear().toString();

    return (
      (!day || day === todayDay) &&
      (!month || month === todayMonth) &&
      (!year || year === todayYear)
    );
  }

  isYesterday(day, month, year) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayDay = yesterday.getDate().toString().padStart(2, "0");
    const yesterdayMonth = (yesterday.getMonth() + 1)
      .toString()
      .padStart(2, "0");
    const yesterdayYear = yesterday.getFullYear().toString();

    return (
      (!day || day === yesterdayDay) &&
      (!month || month === yesterdayMonth) &&
      (!year || year === yesterdayYear)
    );
  }

  // Método para navegar para o registro de atividade ao clicar em "Ver detalhes"
  navigateToActivity(event) {
    event.preventDefault();
    event.stopPropagation();

    const activityId = event.currentTarget.dataset.id;
    if (!activityId) {
      // console.error("ID da atividade não encontrado");
      return;
    }

    // Extrair o prefixo do ID para identificar o tipo de registro
    const idPrefix = activityId.split("-")[0];
    let recordId = activityId.split("-")[1]; // O ID real do registro após o prefixo

    if (!recordId) {
      // console.error("ID do registro não pôde ser extraído", activityId);
      return;
    }

    // Determinar o objectApiName com base no prefixo do ID
    let objectApiName;
    if (idPrefix === "task") {
      objectApiName = "Task";
    } else if (idPrefix === "event") {
      objectApiName = "Event";
    } else if (idPrefix === "lead") {
      objectApiName = "Lead";
    } else if (idPrefix === "opp") {
      objectApiName = "Opportunity";
    } else {
      // console.error("Tipo de atividade desconhecido", idPrefix);
      return;
    }

    // Navegar para a página de detalhes do registro
    this[NavigationMixin.Navigate]({
      type: "standard__recordPage",
      attributes: {
        recordId: recordId,
        objectApiName: objectApiName,
        actionName: "view"
      }
    });

    // Fechar o modal após a navegação
    this.closeHistoryModal();
  }

  // Método para carregar mais atividades quando o usuário rolou até o final
  loadMoreActivities() {
    if (this.isLoadingMoreActivities) {
      return; // Evitar múltiplas requisições simultâneas
    }

    // Verificar se ainda há mais registros para carregar
    if (this.userActivities.length >= this.activitiesTotalCount) {
      return; // Já carregamos todos os registros
    }

    this.isLoadingMoreActivities = true;
    this.activitiesOffset += this.activitiesBatchSize;

    // O wire é reativo e será acionado automaticamente quando activitiesOffset mudar
  }

  // Método para detectar quando o usuário rolou até o final do modal
  handleActivitiesScroll(event) {
    const container = event.target;

    // Verificar se rolou até próximo do final
    if (
      !this.isLoadingMoreActivities &&
      container.scrollHeight - container.scrollTop - container.clientHeight <
        100
    ) {
      this.loadMoreActivities();
    }
  }

  // Método para navegar para o lead relacionado quando clicar em "Ver lead"
  navigateToRelatedLead(event) {
    event.preventDefault();
    event.stopPropagation();

    const leadId = event.currentTarget.dataset.id;
    if (!leadId) {
      // console.error("ID do lead não encontrado");
      return;
    }

    // Navegar para a página de detalhes do lead
    this[NavigationMixin.Navigate]({
      type: "standard__recordPage",
      attributes: {
        recordId: leadId,
        objectApiName: "Lead",
        actionName: "view"
      }
    });
  }
}