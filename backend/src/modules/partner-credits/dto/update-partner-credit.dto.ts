import { PartialType } from '@nestjs/swagger';
import { CreatePartnerCreditDto } from './create-partner-credit.dto';

export class UpdatePartnerCreditDto extends PartialType(CreatePartnerCreditDto) {}
