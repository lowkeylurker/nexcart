import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Post,
  Query
} from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { StorageService } from '~/common/providers/storage.service'
import {
  PresignedUrlDto,
  PresignedUrlResponseDto,
  DeleteFileDto
} from './storage.dto'

@ApiTags('Storage')
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('presigned-url')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get a presigned URL for file upload' })
  @ApiResponse({
    status: 200,
    description: 'Presigned URL generated successfully',
    type: PresignedUrlResponseDto
  })
  async getPresignedUrl(
    @Body() dto: PresignedUrlDto
  ): Promise<PresignedUrlResponseDto> {
    const { folder, filename, contentType } = dto
    const result = await this.storageService.getPresignedUrl(
      folder,
      filename,
      contentType
    )
    return result
  }

  @Delete('file')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a file from storage' })
  @ApiResponse({
    status: 204,
    description: 'File deleted successfully'
  })
  async deleteFile(@Query() dto: DeleteFileDto): Promise<void> {
    await this.storageService.deleteFile(dto.key)
  }
}
