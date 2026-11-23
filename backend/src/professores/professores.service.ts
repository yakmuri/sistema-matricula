import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { RegraDeNegocioException } from '../common/errors/regra-de-negocio.exception';
import { PaginacaoDto, paginar } from '../common/pagination/paginacao';
import { escapeLike } from '../common/utils/escape-like';
import { CriarProfessorDto } from './dto/professor.dto';
import { Professor } from './professor.entity';

@Injectable()
export class ProfessoresService {
  constructor(@InjectRepository(Professor) private readonly repo: Repository<Professor>) {}

  async listar({ page, pageSize, q }: PaginacaoDto) {
    const like = q ? `%${escapeLike(q)}%` : undefined;
    const [data, total] = await this.repo.findAndCount({
      where: like ? [{ nome: ILike(like) }, { email: ILike(like) }] : undefined,
      order: { nome: 'ASC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return paginar(data, total, { page, pageSize });
  }

  async criar(dto: CriarProfessorDto) {
    if (await this.repo.existsBy({ email: dto.email })) {
      throw new RegraDeNegocioException(
        'EMAIL_DUPLICADO',
        `Já existe um professor com o e-mail ${dto.email}`,
        HttpStatus.CONFLICT,
      );
    }
    return this.repo.save(this.repo.create(dto));
  }
}