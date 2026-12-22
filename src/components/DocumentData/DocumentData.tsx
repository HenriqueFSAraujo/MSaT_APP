import { useState } from 'react';
import { useForm, FormProvider, FieldValues } from 'react-hook-form';
import { InputFile } from '../common/InputFile/InputFile';
import { CheckCircle2, Download, Eye, FileText, Minus } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Button } from '../ui/button';
import { DOCUMENT_GROUPS, FormValues } from './form.ds';
import { toast } from '@/utils/toast';
import { useTabStore } from '@/store/tabStore';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '../ui/card';
import {
  PostMultipleDocumentsData,
  DocumentUploadPayload,
  useAllDocumentsList,
  useViewDocument,
  useDeleteDocument,
} from '@/services/queries/forms/DocumentData';

// Todos os tipos de documentos disponíveis
const ALL_DOCUMENT_TYPES = DOCUMENT_GROUPS.flat().map(doc => doc.name);

export const DocumentData = ({ label }: { label: string }) => {
  const { id: StudentId } = useParams<{ id: string }>();

  const { mutate: uploadDocuments, isPending: isUploading } = PostMultipleDocumentsData();
  const { mutate: deleteDocument, isPending: isDeletingDocument } = useDeleteDocument();
  const [isReviewingDocuments, setIsReviewingDocuments] = useState(false);
  const {
    data: documentsList,
    isLoading: isLoadingDocuments,
    isError: isDocumentsError,
    refetch: refetchDocuments,
  } = useAllDocumentsList(Number(StudentId), ALL_DOCUMENT_TYPES);
  const { mutate: viewDocument } = useViewDocument();
  const hasSavedDocuments = (documentsList?.length ?? 0) > 0;

  const methods = useForm<FormValues>({
    defaultValues: {
      singleRegistryRegistration: '',
      maritalStatus: '',
      identityDocuments: '',
      guardianshipDocuments: '',
      vaccinationCard: '',
      proofOfResidence: '',
      workContract: '',
      bankingRelationsReport: '',
      proofOfIncome: '',
      supportingDocumentation: '',
      bankStatements: '',
      businessDocuments: '',
      taxDocuments: '',
      meiDocuments: '',
      healthDisability: '',
      familyComposition: '',
      governmentProgram: '',
    },
  });
  const formValues = methods.watch();

  const setSelectedTab = useTabStore((state) => state.setSelectedTab);

  // Função para obter documentos de um tipo específico
  const getDocumentsByType = (documentType: string) => {
    if (!documentsList) return [];
    return documentsList.filter(doc => doc.documentType === documentType);
  };

  const hasValidFile = (fieldName: keyof FormValues) => {
    // Se já existem documentos salvos, considerar como válido
    const savedDocuments = getDocumentsByType(fieldName);
    if (savedDocuments.length > 0) return true;

    const value = formValues[fieldName];
    if (typeof value === 'string') return false;

    // Suporte para múltiplos arquivos
    const hasFiles = value?.files && value.files.length > 0;
    // Compatibilidade com versão anterior
    const hasFile = value?.file?.value instanceof File;

    return hasFiles || hasFile;
  };

  const onSubmit = async (data: FieldValues) => {
    try {
      if (!StudentId) {
        toast.error('Erro', 'ID do aluno não encontrado. Atualize a página e tente novamente.');
        return;
      }

      const documentsToUpload: DocumentUploadPayload[] = [];

      for (const [fieldName, fieldData] of Object.entries(data)) {
        if (!fieldData) continue;

        // Suporte para múltiplos arquivos (nova versão)
        if (fieldData.files && fieldData.files.length > 0) {
          fieldData.files.forEach((fileItem: { value: File; mimeType: string }) => {
            if (fileItem.value instanceof File) {
              documentsToUpload.push({
                file: fileItem.value,
                userId: Number(StudentId),
                documentType: fieldName, // Sempre usa o fieldName como tipo de documento
              });
            }
          });
        }
        // Compatibilidade com versão anterior (arquivo único)
        else if (fieldData.file?.value instanceof File) {
          documentsToUpload.push({
            file: fieldData.file.value,
            userId: Number(StudentId),
            documentType: fieldName, // Sempre usa o fieldName como tipo de documento
          });
        }
      }

      const completeStep = () => {
        const { markTabAsCompleted } = useTabStore.getState();
        markTabAsCompleted('required_documents', StudentId);
        setSelectedTab('property_relations');
      };
      const isReviewing = isReviewingDocuments || hasSavedDocuments;

      if (documentsToUpload.length === 0) {
        if (isReviewing) {
          toast.success('Revisão concluída', 'As alterações nos documentos foram salvas.');
          setIsReviewingDocuments(false);
          return;
        }
        toast.success('Etapa concluída', 'Você pode continuar sem enviar documentos.');
        completeStep();
        return;
      }

      uploadDocuments(documentsToUpload, {
        onSuccess: () => {
          toast.success('Sucesso!', 'Documentos enviados com sucesso!');
          refetchDocuments();
          if (isReviewing) {
            setIsReviewingDocuments(false);
          } else {
            completeStep();
          }
        },
        onError: () => {
          toast.error('Erro no envio', 'Ocorreu um erro ao processar os documentos. Tente novamente.');
        },
      });
    } catch (error) {
      console.error('Erro no processamento:', error);
      toast.error('Erro no envio', 'Ocorreu um erro ao processar os documentos. Tente novamente.');
    }
  };

  // Função para visualizar documento
  const handleViewDocument = (documentId: number, documentType: string) => {
    if (!StudentId) return;
    viewDocument({
      documentId,
      documentType,
      userId: Number(StudentId),
    });
  };

  const handleDeleteDocument = (documentId: number, fileName: string) => {
    if (!StudentId) {
      toast.error('Erro', 'ID do aluno não encontrado. Atualize a página e tente novamente.');
      return;
    }

    const confirmed = window.confirm(
      `Deseja remover "${fileName}"? O arquivo será excluído e precisará ser selecionado novamente no bloco correto.`,
    );
    if (!confirmed) return;

    deleteDocument({ documentId, userId: Number(StudentId) });
  };

  return (
    <FormProvider {...methods}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-semibold text-gray-700 text-center mx-6 mb-4">{label}</CardTitle>
          <CardDescription className='text-md text-muted-foreground text-center'>
            <a href="/TUTORIAIS.pdf" download>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                Em caso de dúvidas, sobre como emitir os documento basta clicar aqui!
                <Download className="mr-1 h-5 w-5 cursor-pointer" />
              </div>
            </a>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isDocumentsError ? (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Não foi possível carregar os documentos. Atualize a página ou entre novamente no sistema.
            </p>
          ) : hasSavedDocuments && !isReviewingDocuments ? (
            <div className="flex flex-col items-center gap-4 rounded-lg border border-blue-200 bg-blue-50 p-6 text-center">
              <p className="text-gray-700">
                Você já enviou {documentsList.length} documento(s). Se algum estiver no bloco incorreto,
                abra a revisão para removê-lo e enviá-lo novamente na categoria correta.
              </p>
              <Button type="button" onClick={() => setIsReviewingDocuments(true)}>
                Revisar documentos
              </Button>
            </div>
          ) : (
            <form onSubmit={methods.handleSubmit(onSubmit)} className="space-y-8">
              {isReviewingDocuments && (
                <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  Para corrigir a categoria de um arquivo, remova-o pela seta vermelha e selecione-o novamente
                  no bloco correto. A remoção será confirmada antes de excluir o arquivo salvo.
                </p>
              )}
              <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
              {DOCUMENT_GROUPS.flat().map(
                ({
                  name,
                  label,
                  options,
                  desc,
                  linkLabel,
                  openLink,
                  downloadLabel,
                  downloadLink,
                }) => (
                  <div
                    key={name}
                    className={`flex h-full flex-col rounded-lg border-2 p-4 transition-colors ${
                      hasValidFile(name as keyof FormValues)
                        ? 'border-green-300 bg-green-50'
                        : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50'
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-medium text-gray-800">{label}</h3>
                      {hasValidFile(name as keyof FormValues) ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      ) : null}
                    </div>

                    <InputFile
                      name={name}
                      id={`file-input-${name}`}
                      accept=".pdf"
                      disabled={
                        formValues[name as keyof FormValues] === 'Não possui' ||
                        isLoadingDocuments ||
                        isDocumentsError ||
                        isDeletingDocument
                      }
                      selectOptions={options}
                      description={desc}
                      linkLabel={linkLabel}
                      openLink={openLink}
                      downloadLabel={downloadLabel}
                      downloadLink={downloadLink}
                      existingFilesCount={getDocumentsByType(name).length}
                    />

                    {getDocumentsByType(name).length > 0 && (
                      <div className="mt-3 border-t border-gray-200 pt-3">
                        <p className="mb-2 text-xs font-medium text-gray-600">
                          Documentos enviados ({getDocumentsByType(name).length}):
                        </p>
                        <div className="space-y-2">
                          {getDocumentsByType(name).map((doc, idx) => (
                            <div
                              key={doc.id}
                              className="flex items-center justify-between rounded-md bg-gray-50 p-2"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-2">
                                <FileText className="h-4 w-4 flex-shrink-0 text-blue-600" />
                                <span className="truncate text-xs text-gray-700">
                                  {doc.nomeArquivo || doc.fileName || `Documento ${idx + 1}`}
                                </span>
                              </div>
                              <div className="flex items-center">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleViewDocument(doc.id, name)}
                                  className="h-7 px-2 text-blue-600 hover:bg-blue-50 hover:text-blue-800"
                                  title="Visualizar documento"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    handleDeleteDocument(
                                      doc.id,
                                      doc.nomeArquivo || doc.fileName || `Documento ${idx + 1}`,
                                    )
                                  }
                                  disabled={isDeletingDocument}
                                  className="h-7 px-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                                  title="Remover documento salvo"
                                  aria-label={`Remover ${doc.nomeArquivo || doc.fileName || `Documento ${idx + 1}`}`}
                                >
                                  <Minus className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ),
              )}
              </div>
              <div className="flex w-full justify-end">
                <Button
                  type="submit"
                  disabled={isUploading || isDeletingDocument || isDocumentsError}
                  className="mt-4 w-35 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white shadow-lg transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isUploading
                    ? 'Enviando...'
                    : isReviewingDocuments || hasSavedDocuments
                      ? 'Salvar alterações'
                      : 'Salvar e continuar'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </FormProvider>
  );
};
