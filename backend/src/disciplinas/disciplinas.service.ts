import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, In, Repository } from 'typeorm';
import { RegraDeNegocioException } from '../common/errors/regra-de-negocio.exception';
import { PaginacaoDto, paginar } from '../common/pagination/paginacao';
import { escapeLike } from '../common/utils/escape-like';
import { AtualizarDisciplinaDto, CriarDisciplinaDto } from './dto/disciplina.dto';
import { Disciplina } from './disciplina.entity';
import { criaCiclo } from './prerequisitos';

const paraResposta = (d: Disciplina) => ({
  id: d.id,
  codigo: d.codigo,
  nome: d.nome,
  cargaHoraria: d.cargaHoraria,
  prerequisitos: [...(d.prerequisitos ?? [])]
    .sort((a, b) => a.codigo.localeCompare(b.codigo))
    .map((p) => ({ id: p.id, codigo: p.codigo, nome: p.nome })),
});

@Injectable()
export class DisciplinasService {
  constructor(@InjectRepository(Disciplina) private readonly repo: Repository<Disciplina>) {}

  async listar({ page, pageSize, q }: PaginacaoDto) {
    const like = q ? `%${escapeLike(q)}%` : undefined;
    const [data, total] = await this.repo.findAndCount({
      where: like ? [{ codigo: ILike(like) }, { nome: ILike(like) }] : undefined,
      relations: { prerequisitos: true },
      order: { codigo: 'ASC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return paginar(data.map(paraResposta), total, { page, pageSize });
  }

  async buscar(id: string) {
    const disciplina = await this.repo.findOne({
      where: { id },
      relations: { prerequisitos: true },
    });
    if (!disciplina) throw new NotFoundException('Disciplina não encontrada');
    return paraResposta(disciplina);
  }

  async criar(dto: CriarDisciplinaDto) {
    await this.garantirCodigoLivre(dto.codigo);
    const prerequisitos = await this.carregarPrerequisitos(dto.prerequisitoIds ?? []);
    // Disciplina nova não tem dependentes, então não há como formar ciclo aqui.
    const criada = await this.repo.save(
      this.repo.create({
        codigo: dto.codigo,
        nome: dto.nome,
        cargaHoraria: dto.cargaHoraria,
        prerequisitos,
      }),
    );
    return this.buscar(criada.id);
  }

  async atualizar(id: string, dto: AtualizarDisciplinaDto) {
    const disciplina = await this.repo.findOne({
      where: { id },
      relations: { prerequisitos: true },
    });
    if (!disciplina) throw new NotFoundException('Disciplina não encontrada');

    if (dto.codigo !== undefined && dto.codigo !== disciplina.codigo) {
      await this.garantirCodigoLivre(dto.codigo);
      disciplina.codigo = dto.codigo;
    }
    if (dto.nome !== undefined) disciplina.nome = dto.nome;
    if (dto.cargaHoraria !== undefined) disciplina.cargaHoraria = dto.cargaHoraria;

    if (dto.prerequisitoIds !== undefined) {
      if (dto.prerequisitoIds.includes(id)) {
        throw new RegraDeNegocioException(
          'PREREQUISITO_AUTORREFERENCIA',
          'Uma disciplina não pode ser pré-requisito dela mesma',
        );
      }
      const novos = await this.carregarPrerequisitos(dto.prerequisitoIds);
      if (criaCiclo(id, dto.prerequisitoIds, await this.carregarArestas())) {
        throw new RegraDeNegocioException(
          'PREREQUISITO_CICLICO',
          'Os pré-requisitos informados criariam uma dependência circular entre disciplinas',
        );
      }
      disciplina.prerequisitos = novos;
    }

    await this.repo.save(disciplina);
    return this.buscar(id);
  }

  private async garantirCodigoLivre(codigo: string) {
    if (await this.repo.existsBy({ codigo })) {
      throw new RegraDeNegocioException(
        'CODIGO_DUPLICADO',
        `Já existe uma disciplina com o código ${codigo}`,
        HttpStatus.CONFLICT,
      );
    }
  }

  private async carregarPrerequisitos(ids: string[]) {
    if (!ids.length) return [];
    const encontrados = await this.repo.findBy({ id: In(ids) });
    if (encontrados.length !== ids.length) {
      throw new RegraDeNegocioException(
        'PREREQUISITO_INEXISTENTE',
        'Um ou mais pré-requisitos informados não existem',
      );
    }
    return encontrados;
  }

  private async carregarArestas() {
    const linhas: { disciplina_id: string; prerequisito_id: string }[] =
      await this.repo.manager.query(
        'SELECT disciplina_id, prerequisito_id FROM disciplina_prerequisitos',
      );
    const arestas = new Map<string, string[]>();
    for (const { disciplina_id, prerequisito_id } of linhas) {
      arestas.set(disciplina_id, [...(arestas.get(disciplina_id) ?? []), prerequisito_id]);
    }
    return arestas;
  }
}